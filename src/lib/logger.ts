/**
 * Isomorphic logger — the single seam for logging anywhere in the app:
 * Server Actions, Server Components, Route Handlers, proxy.ts, and
 * "use client" components all call the exact same
 * logger.debug/info/warn/error(event, data?).
 *
 * ── Log shape ────────────────────────────────────────────────────────────
 * Every call is REQUIRED to pass a short, machine-readable event name
 * (e.g. "API_RESPONSE_ERROR", "NAVBAR_SIGN_OUT_CLICKED") plus an optional
 * data object of structured context. There is no free-text-only logging —
 * every log line CloudWatch receives is a single, unprefixed JSON object:
 *
 *   { "level": "ERROR", "event": "API_RESPONSE_ERROR", "source": "server",
 *     "method": "POST", "endpoint": "/officers", "status": 500,
 *     "timestamp": "2026-09-18T15:00:00.000Z" }
 *
 * Unprefixed and JSON-native on purpose: CloudWatch Logs Insights only
 * auto-discovers fields (fields event, status, endpoint) when the raw log
 * message IS the JSON object, with nothing before the {. This is what
 * makes it fast for QA to filter ("show me every API_RESPONSE_ERROR") without
 * writing a parse expression by hand.
 *
 * ── Transport (two paths, LUP-2133) ───────────────────────────────────────
 * - Server-side calls forward the envelope DIRECTLY, in-process, to
 *   lib/cloudwatch-logs.ts (PutLogEvents) — no network hop. This module
 *   still can't import cloudwatch-logs.ts (and therefore the AWS SDK)
 *   at the top level, since it's shared with client components and that
 *   would break the browser bundle — so the import is a runtime-only
 *   import(), reached exclusively from the typeof window === "undefined"
 *   branch, which never executes in the browser.
 * - Browser calls ship their envelope via fetch to POST /api/client-logs
 *   (the only place, besides here, that's allowed to reach
 *   cloudwatch-logs.ts), since the browser has no AWS credentials and
 *   can't call the SDK directly.
 *
 * Earlier version of this file had BOTH paths go through the HTTP endpoint
 * (including the server, via a loopback fetch to its own
 * 127.0.0.1:$PORT), for a single uniform code path. That hairpin turned
 * out to reliably fail with ECONNREFUSED: this container's Next.js server
 * binds only to the platform-assigned hostname (confirmed via the startup
 * banner and .next/standalone/server.js's process.env.HOSTNAME handling),
 * never to 127.0.0.1 — regardless of load, and regardless of forcing
 * HOSTNAME=0.0.0.0 at the Docker image level (the platform overrides it).
 * Calling putLogEvent directly server-side sidesteps that entirely: no
 * loopback connection is ever attempted for server-originated logs.
 *
 * debug output is gated behind the runtime debug flag (set from AppConfig via
 * logger.setDebug, see getConfig().debug). info / warn / error always emit.
 */

const CLIENT_LOGS_PATH = "/api/client-logs";

let debugEnabled = false;

/** Enables or disables logger.debug output. Driven by the runtime debug flag. */
function setDebug(enabled: boolean): void {
  debugEnabled = enabled;
}

/**
 * JSON.stringify replacer: Error instances serialize to {} by default
 * (message/stack are non-enumerable), which would silently drop the
 * whole point of logging one. Every call site that logs a caught exception
 * relies on this to actually show up.
 */
function jsonReplacer(_key: string, value: unknown): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  return value;
}

/**
 * Builds the one-line JSON envelope sent to CloudWatch for a single log
 * call: { ...data, level, event, source, timestamp }. The four envelope
 * fields are spread LAST so they always win over an accidental same-named
 * key in data.
 */
export function formatLog(
  level: string,
  event: string,
  data: Record<string, unknown> = {},
): string {
  const envelope = {
    ...data,
    level,
    event,
    source: typeof window === "undefined" ? "server" : "browser",
    timestamp: new Date().toISOString(),
  };
  return JSON.stringify(envelope, jsonReplacer);
}

/**
 * Lazily resolves cloudwatch-logs.ts once and reuses the same module
 * reference for every subsequent server-side log call, instead of issuing a
 * fresh import() per call — cheaper, and avoids any ambiguity about
 * whether concurrent import() calls for the same specifier are guaranteed
 * to resolve to the exact same module instance.
 */
let cloudwatchLogsPromise: Promise<typeof import("./cloudwatch-logs")> | null =
  null;

function getCloudwatchLogs(): Promise<typeof import("./cloudwatch-logs")> {
  if (!cloudwatchLogsPromise) {
    cloudwatchLogsPromise = import("./cloudwatch-logs");
  }
  return cloudwatchLogsPromise;
}

/**
 * Server-side path: hands the envelope directly to cloudwatch-logs.ts,
 * in-process — no network call. import() is intentionally runtime-only
 * (never hoisted/statically bundled by the caller) so this branch, which
 * never executes in the browser, can't drag @aws-sdk/client-cloudwatch-logs
 * into the client bundle.
 */
async function sendServer(line: string): Promise<void> {
  try {
    const { putLogEvent } = await getCloudwatchLogs();
    await putLogEvent(line);
  } catch {
    // Never let a logging failure surface to the caller — putLogEvent
    // itself already swallows its own errors, this is just an extra
    // guard around the dynamic import.
  }
}

/**
 * Caps how many concurrent /api/client-logs requests the browser fires at
 * once. Defensive pacing, not a fix for anything specific on this path
 * (browsers already cap concurrent connections per origin) — kept for
 * symmetry and to avoid bursts on pages that log many events in one tick.
 */
const MAX_CONCURRENT_SENDS = 5;
let inFlightSends = 0;
const sendQueue: Array<() => void> = [];

function runQueuedSend(): void {
  if (inFlightSends >= MAX_CONCURRENT_SENDS) return;
  const next = sendQueue.shift();
  if (!next) return;
  inFlightSends++;
  next();
}

/** Browser-side path: ships the envelope to POST /api/client-logs over a
 * real HTTP request (relative URL, resolves against the page origin).
 * Fire-and-forget, never throws. */
function sendBrowser(body: string): void {
  const dispatch = () => {
    try {
      fetch(CLIENT_LOGS_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        // Lets the request outlive a page unload (e.g. logging right before
        // navigation) without needing to await it.
        keepalive: true,
      })
        .catch(() => {})
        .finally(() => {
          inFlightSends--;
          runQueuedSend();
        });
    } catch {
      // fetch itself can throw synchronously in some environments (e.g. CSP
      // blocking) — swallow, logging must never break the caller.
      inFlightSends--;
      runQueuedSend();
    }
  };

  if (inFlightSends < MAX_CONCURRENT_SENDS) {
    inFlightSends++;
    dispatch();
  } else {
    sendQueue.push(dispatch);
  }
}

function send(
  level: string,
  event: string,
  data: Record<string, unknown> = {},
): void {
  const line = formatLog(level, event, data);

  // In local dev there's no AWS credentials — putLogEvent swallows the
  // failure and the log vanishes. Mirror the line to stdout so the
  // structured logs are visible in the next dev console too.
  if (process.env.NODE_ENV !== "production") {
    // eslint-disable-next-line no-console
    console.log(line);
    return;
  }

  if (typeof window === "undefined") {
    void sendServer(line);
  } else {
    sendBrowser(line);
  }
}

export const logger = {
  setDebug,
  /** Verbose, request-level logging. Only emits when debug is enabled. */
  debug(event: string, data?: Record<string, unknown>): void {
    if (!debugEnabled) return;
    send("DEBUG", event, data);
  },
  /** Informational logging. Always emits. */
  info(event: string, data?: Record<string, unknown>): void {
    send("INFO", event, data);
  },
  /** Warning logging. Always emits. */
  warn(event: string, data?: Record<string, unknown>): void {
    send("WARN", event, data);
  },
  /** Error logging. Always emits. */
  error(event: string, data?: Record<string, unknown>): void {
    send("ERROR", event, data);
  },
};
