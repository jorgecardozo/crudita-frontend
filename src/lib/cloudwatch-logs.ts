import {
  CloudWatchLogsClient,
  CreateLogStreamCommand,
  PutLogEventsCommand,
  ResourceAlreadyExistsException,
} from "@aws-sdk/client-cloudwatch-logs";

/**
 * Forwards log lines to CloudWatch Logs — the ONLY place in the app that
 * touches the AWS SDK for logging. Imported exclusively by
 * app/api/client-logs/route.ts (a Route Handler, always Node.js runtime).
 *
 * We deliberately do NOT rely on console.* + the ECS awslogs driver: every
 * log line — whether it originates in the browser, a Server Action, or
 * proxy.ts — is written to CloudWatch directly via PutLogEvents. See
 * lib/logger.ts for why that means this module can never be imported from
 * logger.ts itself (it's shared with client components, which can't load
 * this Node-only SDK).
 *
 * No credentials are passed to the client on purpose — the AWS SDK v3
 * default credential provider chain detects the ECS Task Role automatically
 * in Fargate (AWS_CONTAINER_CREDENTIALS_RELATIVE_URI). Passing
 * fromInstanceMetadata() (EC2/Beanstalk-style credentials) would NOT work
 * here, since Fargate tasks have no EC2 instance metadata endpoint.
 *
 * Truncates + never throws: a logging failure (missing IAM permission,
 * misconfigured log group, network blip) must never surface as a 500 to
 * whoever is just trying to log a message.
 */

/** Hard cap on the message we forward — CloudWatch's own limit is 256KB per
 * event, but a log line has no legitimate reason to be anywhere near that
 * large. Keeps a single noisy caller from ballooning ingestion cost. */
const MAX_MESSAGE_LENGTH = 8_000;

/** Fallback region if AWS_REGION isn't set in the task definition. Fargate
 * sets this automatically in every deployed environment; the fallback only
 * matters for misconfiguration, not local dev (which never reaches this far
 * — see the CLOUDWATCH_LOG_GROUP check below). */
const DEFAULT_REGION = "us-east-1";

let client: CloudWatchLogsClient | null = null;
/** Log streams we've already confirmed exist, so we don't call
 * CreateLogStream on every single log line (one API call per stream name,
 * not per event). Cleared implicitly on container restart. */
const knownStreams = new Set<string>();

function getClient(): CloudWatchLogsClient {
  if (!client) {
    client = new CloudWatchLogsClient({
      region: process.env.AWS_REGION ?? DEFAULT_REGION,
    });
  }
  return client;
}

/** One log stream per day keeps stream count bounded while still letting
 * CloudWatch Logs Insights queries scope naturally by date. */
function todayStreamName(): string {
  return new Date().toISOString().slice(0, 10);
}

async function ensureLogStream(
  logGroupName: string,
  logStreamName: string,
): Promise<void> {
  const key = `${logGroupName}/${logStreamName}`;
  if (knownStreams.has(key)) return;

  try {
    await getClient().send(
      new CreateLogStreamCommand({ logGroupName, logStreamName }),
    );
  } catch (error) {
    if (!(error instanceof ResourceAlreadyExistsException)) throw error;
  }
  knownStreams.add(key);
}

/**
 * Sends a single log line to CloudWatch Logs via PutLogEvents.
 *
 * line is expected to already be the final, complete JSON envelope built
 * by lib/logger.ts ({ level, event, source, timestamp, ...data }) — this
 * function forwards it byte-for-byte as the CloudWatch log event message, on
 * purpose: an unprefixed JSON line is what lets CloudWatch Logs Insights
 * auto-discover fields (fields event, status, endpoint) for QA to query.
 *
 * Falls back to console.log ONLY when CLOUDWATCH_LOG_GROUP is unset
 * (local dev — no agent, no Task Role, nothing to write to) so developers
 * still see the line in their terminal instead of it silently disappearing.
 * This is the one intentional exception to "no console.log in this project"
 * — there is no CloudWatch to fall back to locally, and this function
 * obviously can't route its own transport failures through itself.
 *
 * @param line - The complete JSON log envelope. Truncated to {@link MAX_MESSAGE_LENGTH}.
 */
export async function putLogEvent(line: string): Promise<void> {
  const truncated =
    line.length > MAX_MESSAGE_LENGTH
      ? `${line.slice(0, MAX_MESSAGE_LENGTH)}…[truncated ${line.length - MAX_MESSAGE_LENGTH}c]`
      : line;

  const logGroupName = process.env.CLOUDWATCH_LOG_GROUP;
  if (!logGroupName) {
    console.log(truncated);
    return;
  }

  const logStreamName = todayStreamName();

  try {
    await ensureLogStream(logGroupName, logStreamName);
    await getClient().send(
      new PutLogEventsCommand({
        logGroupName,
        logStreamName,
        logEvents: [{ message: truncated, timestamp: Date.now() }],
      }),
    );
  } catch (error) {
    // Never let a logging failure bubble up to the caller (would turn a
    // harmless log call into a 500 for whoever's logging it).
    console.error("[cloudwatch-logs] Failed to forward log event:", error);
  }
}
