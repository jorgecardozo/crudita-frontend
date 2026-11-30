// Libraries
import { type NextRequest, NextResponse } from "next/server";

// Libs
import { putLogEvent } from "@/lib/cloudwatch-logs";

/**
 * Receives log envelopes from lib/logger.ts's browser path and forwards
 * them to CloudWatch Logs.
 *
 * This is the hop the browser can't skip: it has no AWS credentials and
 * can't bundle the Node-only AWS SDK. This Route Handler runs inside the
 * Fargate container in the Node.js runtime, which has both the Task Role
 * and the SDK — see lib/cloudwatch-logs.ts for the actual PutLogEvents
 * call.
 *
 * Server-side callers (Server Actions/Components, proxy.ts) do NOT go
 * through this route — logger.ts calls putLogEvent directly, in-process,
 * for those (see its module doc for why: the server hairpinning an HTTP
 * call to itself via 127.0.0.1 reliably failed with ECONNREFUSED in this
 * environment, LUP-2133).
 *
 * The request body IS the final CloudWatch log line — logger.ts already
 * built the full JSON envelope ({ level, event, source, timestamp, ...data }).
 * This handler only validates it and forwards the raw text byte-for-byte, so
 * the log line CloudWatch stores is unprefixed, parseable JSON (required for
 * CloudWatch Logs Insights to auto-discover fields like event or status).
 *
 * runtime = "nodejs" is set explicitly (rather than relying on the
 * default) because the whole design depends on this route never being
 * bundled for the Edge Runtime — it's the only file allowed to import
 * cloudwatch-logs.ts.
 *
 * Always responds fast and never leaks internal errors to the caller —
 * logging must never become a source of failures elsewhere in the app.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_LEVELS = new Set(["DEBUG", "INFO", "WARN", "ERROR"]);
/** Defense in depth on top of cloudwatch-logs.ts's own truncation — reject
 * grossly oversized payloads before they're even parsed/forwarded. */
const MAX_BODY_LENGTH = 16_000;

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!raw || raw.length > MAX_BODY_LENGTH) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  let envelope: { level?: unknown; event?: unknown };
  try {
    envelope = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (typeof envelope.level !== "string" || !VALID_LEVELS.has(envelope.level)) {
    return NextResponse.json({ error: "Invalid level" }, { status: 400 });
  }
  if (typeof envelope.event !== "string" || !envelope.event) {
    return NextResponse.json({ error: "Missing event" }, { status: 400 });
  }

  // Fire-and-forget from the caller's perspective, but we still await it here
  // so cloudwatch-logs.ts's own error handling runs before the response is
  // sent — it never throws, so this can't turn into a 500.
  await putLogEvent(raw);

  return new NextResponse(null, { status: 202 });
}
