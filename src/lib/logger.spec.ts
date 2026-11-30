import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// sendServer reaches cloudwatch-logs.ts via a runtime-only import() (see
// logger.ts's module doc for why it can't be a static import). vi.mock
// intercepts that the same way it would a static import.
const putLogEventMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("./cloudwatch-logs", () => ({ putLogEvent: putLogEventMock }));

import { formatLog, logger } from "./logger";

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
  vi.stubGlobal("fetch", fetchMock);
  putLogEventMock.mockClear();
  // logger.send() mirrors lines to console.log instead of transporting them
  // outside production — under vitest NODE_ENV is "test", so stub it to reach
  // the real sendServer/sendBrowser paths under test.
  vi.stubEnv("NODE_ENV", "production");
});

afterEach(() => {
  logger.setDebug(false);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("formatLog", () => {
  it("produces a one-line JSON envelope with level, event, source, data and timestamp", () => {
    const line = formatLog("INFO", "SOME_EVENT", { foo: "bar" });
    const parsed = JSON.parse(line);
    expect(parsed).toMatchObject({
      level: "INFO",
      event: "SOME_EVENT",
      source: "server",
      foo: "bar",
    });
    expect(typeof parsed.timestamp).toBe("string");
  });

  it("serializes Error values in data (message/stack, not '{}')", () => {
    const line = formatLog("ERROR", "SOME_EVENT", {
      error: new Error("boom"),
    });
    const parsed = JSON.parse(line);
    expect(parsed.error).toMatchObject({ name: "Error", message: "boom" });
    expect(typeof parsed.error.stack).toBe("string");
  });

  it("envelope fields (level, event, source, timestamp) win over colliding data keys", () => {
    const line = formatLog("INFO", "SOME_EVENT", { level: "HIJACKED" });
    const parsed = JSON.parse(line);
    expect(parsed.level).toBe("INFO");
  });
});

// ─── Server-side (no window) — calls putLogEvent directly, in-process ────
//
// LUP-2133: this used to hairpin through fetch to the container's own
// POST /api/client-logs (loopback via 127.0.0.1:$PORT). That reliably
// failed with ECONNREFUSED in the deployed environment — this Next.js
// server binds only to the platform-assigned hostname, never to 127.0.0.1,
// regardless of load or of forcing HOSTNAME=0.0.0.0 at the Docker image
// level (the platform overrides it). Calling putLogEvent directly
// sidesteps the network entirely for server-originated logs.

describe("logger — server (no window)", () => {
  it("suppresses debug output when debug is disabled", async () => {
    logger.setDebug(false);
    logger.debug("HIDDEN_EVENT");
    await Promise.resolve();
    expect(putLogEventMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("emits debug output directly to cloudwatch-logs when debug is enabled", async () => {
    logger.setDebug(true);
    logger.debug("SHOWN_EVENT", { foo: "bar" });

    await vi.waitFor(() => expect(putLogEventMock).toHaveBeenCalledTimes(1));
    const [line] = putLogEventMock.mock.calls[0];
    expect(JSON.parse(line)).toMatchObject({
      level: "DEBUG",
      event: "SHOWN_EVENT",
      source: "server",
      foo: "bar",
    });
  });

  it("always ships info, warn and error regardless of the debug flag", async () => {
    logger.setDebug(false);
    logger.info("INFO_EVENT");
    logger.warn("WARN_EVENT");
    logger.error("ERROR_EVENT");

    await vi.waitFor(() => expect(putLogEventMock).toHaveBeenCalledTimes(3));
    const events = putLogEventMock.mock.calls.map(
      ([line]) => JSON.parse(line).event,
    );
    expect(events).toEqual(["INFO_EVENT", "WARN_EVENT", "ERROR_EVENT"]);
  });

  it("passes structured data through untouched", async () => {
    logger.error("AUTH_CALLBACK_UNEXPECTED_ERROR", {
      error: new Error("boom"),
    });

    await vi.waitFor(() => expect(putLogEventMock).toHaveBeenCalledTimes(1));
    const parsed = JSON.parse(putLogEventMock.mock.calls[0][0]);
    expect(parsed.event).toBe("AUTH_CALLBACK_UNEXPECTED_ERROR");
    expect(parsed.error).toMatchObject({ name: "Error", message: "boom" });
  });

  it("never throws even if putLogEvent rejects", () => {
    putLogEventMock.mockRejectedValueOnce(new Error("aws down"));
    expect(() => logger.info("SOME_EVENT")).not.toThrow();
  });

  it("never touches the network on the server — no fetch call at all", async () => {
    logger.info("SOME_EVENT");
    await vi.waitFor(() => expect(putLogEventMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

// ─── Browser (window defined) ───────────────────────────────────────────────

describe("logger — browser (window defined)", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
  });

  it("ships info/warn/error to the relative /api/client-logs path", () => {
    logger.info("NAVBAR_SIGN_OUT_CLICKED");
    logger.warn("SOME_WARN_EVENT");
    logger.error("SOME_ERROR_EVENT");

    expect(fetchMock).toHaveBeenCalledTimes(3);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/client-logs");
    expect(init.method).toBe("POST");
    expect(init.keepalive).toBe(true);
    expect(JSON.parse(init.body)).toMatchObject({
      level: "INFO",
      event: "NAVBAR_SIGN_OUT_CLICKED",
      source: "browser",
    });
    expect(putLogEventMock).not.toHaveBeenCalled();
  });

  it("still gates debug behind the debug flag in the browser", () => {
    logger.setDebug(false);
    logger.debug("HIDDEN_EVENT");
    expect(fetchMock).not.toHaveBeenCalled();

    logger.setDebug(true);
    logger.debug("SHOWN_EVENT");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("never throws even if fetch rejects", () => {
    fetchMock.mockRejectedValue(new Error("network down"));
    expect(() => logger.info("SOME_EVENT")).not.toThrow();
  });

  // The concurrency limiter now only applies to the browser path — server
  // logs no longer go over the network at all (LUP-2133).
  it("caps concurrent requests and queues the rest instead of firing all at once", async () => {
    const resolvers: Array<() => void> = [];
    fetchMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvers.push(() => resolve(new Response(null, { status: 202 })));
        }),
    );

    for (let i = 0; i < 7; i++) {
      logger.info(`EVENT_${i}`);
    }

    // Only the cap fires immediately; the rest wait in the queue.
    expect(fetchMock).toHaveBeenCalledTimes(5);

    // Resolving one in-flight request frees a slot for the next queued one.
    resolvers[0]();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));

    resolvers[1]();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(7));

    // Drain the rest so no in-flight/queued state leaks into later tests —
    // the send queue lives at module scope, not reset between `it`s.
    for (const resolve of resolvers.slice(2)) resolve();
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(7));
  });
});
