import { NextRequest } from "next/server";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockedFunction,
  vi,
} from "vitest";

import { putLogEvent } from "@/lib/cloudwatch-logs";

import { POST } from "./route";

vi.mock("@/lib/cloudwatch-logs", () => ({
  putLogEvent: vi.fn(),
}));

const putEvent = putLogEvent as MockedFunction<typeof putLogEvent>;

function buildRequest(body: string): NextRequest {
  return new NextRequest("http://localhost/api/client-logs", {
    method: "POST",
    body,
  });
}

function envelope(fields: Record<string, unknown>): string {
  return JSON.stringify({
    level: "INFO",
    event: "SOME_EVENT",
    source: "browser",
    timestamp: "2026-09-18T00:00:00.000Z",
    ...fields,
  });
}

beforeEach(() => {
  putEvent.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/client-logs", () => {
  it("forwards a valid envelope to CloudWatch byte-for-byte and responds 202", async () => {
    const body = envelope({ level: "ERROR", event: "API_RESPONSE_ERROR" });
    const res = await POST(buildRequest(body));

    expect(res.status).toBe(202);
    expect(putEvent).toHaveBeenCalledWith(body);
  });

  it("rejects a payload with an unrecognized level with 400", async () => {
    const res = await POST(buildRequest(envelope({ level: "NOT_A_LEVEL" })));
    expect(res.status).toBe(400);
    expect(putEvent).not.toHaveBeenCalled();
  });

  it("rejects a payload with a missing level with 400", async () => {
    const res = await POST(
      buildRequest(JSON.stringify({ event: "SOME_EVENT" })),
    );
    expect(res.status).toBe(400);
    expect(putEvent).not.toHaveBeenCalled();
  });

  it("rejects a payload without an event with 400", async () => {
    const res = await POST(buildRequest(JSON.stringify({ level: "INFO" })));
    expect(res.status).toBe(400);
    expect(putEvent).not.toHaveBeenCalled();
  });

  it("rejects an empty body with 400 and never calls CloudWatch", async () => {
    const res = await POST(buildRequest(""));
    expect(res.status).toBe(400);
    expect(putEvent).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON with 400", async () => {
    const res = await POST(buildRequest("{not json"));
    expect(res.status).toBe(400);
    expect(putEvent).not.toHaveBeenCalled();
  });

  it("rejects an oversized payload with 400", async () => {
    const res = await POST(buildRequest(envelope({ big: "a".repeat(20_000) })));
    expect(res.status).toBe(400);
    expect(putEvent).not.toHaveBeenCalled();
  });
});
