import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendMock = vi.fn();

vi.mock("@aws-sdk/client-cloudwatch-logs", async () => {
  const actual = await vi.importActual<
    typeof import("@aws-sdk/client-cloudwatch-logs")
  >("@aws-sdk/client-cloudwatch-logs");
  return {
    ...actual,
    // mockImplementation must return a real constructor — an arrow function
    // cannot be new'd, which is exactly what cloudwatch-logs.ts does.
    CloudWatchLogsClient: vi
      .fn()
      .mockImplementation(function CloudWatchLogsClient() {
        return { send: sendMock };
      }),
  };
});

async function loadModule() {
  return import("./cloudwatch-logs");
}

beforeEach(() => {
  vi.resetModules();
  sendMock.mockReset();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const SAMPLE_LINE = JSON.stringify({
  level: "INFO",
  event: "SOME_EVENT",
  source: "server",
  timestamp: "2026-09-18T00:00:00.000Z",
});

describe("putLogEvent", () => {
  it("falls back to console.log when CLOUDWATCH_LOG_GROUP is unset (local dev)", async () => {
    vi.stubEnv("CLOUDWATCH_LOG_GROUP", "");
    const { putLogEvent } = await loadModule();

    await putLogEvent(SAMPLE_LINE);

    expect(console.log).toHaveBeenCalledWith(SAMPLE_LINE);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("creates the log stream then puts the event when the log group is configured", async () => {
    vi.stubEnv(
      "CLOUDWATCH_LOG_GROUP",
      "/ecs/LupitaECSCluster/FrontCrudService/app-logs",
    );
    sendMock.mockResolvedValue({});
    const { putLogEvent } = await loadModule();

    await putLogEvent(SAMPLE_LINE);

    expect(sendMock).toHaveBeenCalledTimes(2);
    const putCall = sendMock.mock.calls[1][0];
    // The exact JSON line is forwarded byte-for-byte — no [LEVEL] prefix —
    // so CloudWatch Logs Insights can auto-discover fields from it.
    expect(putCall.input.logEvents[0].message).toBe(SAMPLE_LINE);
  });

  it("does not fail when the log stream already exists", async () => {
    vi.stubEnv("CLOUDWATCH_LOG_GROUP", "/app-logs");
    const { ResourceAlreadyExistsException } = await vi.importActual<
      typeof import("@aws-sdk/client-cloudwatch-logs")
    >("@aws-sdk/client-cloudwatch-logs");
    sendMock
      .mockRejectedValueOnce(
        new ResourceAlreadyExistsException({
          message: "exists",
          $metadata: {},
        }),
      )
      .mockResolvedValueOnce({});
    const { putLogEvent } = await loadModule();

    await expect(putLogEvent(SAMPLE_LINE)).resolves.toBeUndefined();
    expect(sendMock).toHaveBeenCalledTimes(2);
  });

  it("swallows unexpected errors instead of throwing", async () => {
    vi.stubEnv("CLOUDWATCH_LOG_GROUP", "/app-logs");
    sendMock.mockRejectedValue(new Error("AccessDenied"));
    const { putLogEvent } = await loadModule();

    await expect(putLogEvent(SAMPLE_LINE)).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalled();
  });

  it("truncates lines longer than the max length", async () => {
    vi.stubEnv("CLOUDWATCH_LOG_GROUP", "");
    const { putLogEvent } = await loadModule();
    const longLine = JSON.stringify({
      level: "INFO",
      event: "SOME_EVENT",
      big: "a".repeat(9_000),
    });

    await putLogEvent(longLine);

    const loggedLine = (console.log as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as string;
    expect(loggedLine.length).toBeLessThan(longLine.length);
    expect(loggedLine).toContain("[truncated");
  });
});
