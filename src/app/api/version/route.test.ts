import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:fs", () => ({
  default: { existsSync: vi.fn(), readFileSync: vi.fn() },
}));

const execSyncMock = vi.fn();
vi.mock("node:child_process", () => ({
  execSync: (...args: unknown[]) => execSyncMock(...args),
}));

vi.mock("@/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

const getConfigMock = vi.fn();
vi.mock("@/lib/config", () => ({
  getConfig: () => getConfigMock(),
}));

const mockedExistsSync = fs.existsSync as ReturnType<typeof vi.fn>;
const mockedReadFileSync = fs.readFileSync as ReturnType<typeof vi.fn>;

const ALL_FLAGS = { showversioninfo: true, showsensitiveversioninfo: true };

async function callRoute(flags: Record<string, boolean> = ALL_FLAGS) {
  getConfigMock.mockResolvedValue({ flags });
  const { GET } = await import("./route");
  return GET();
}

function versionFileContains(data: unknown) {
  mockedExistsSync.mockReturnValue(true);
  mockedReadFileSync.mockReturnValue(JSON.stringify(data));
}

beforeEach(() => {
  execSyncMock.mockReset();
  mockedExistsSync.mockReset();
  mockedReadFileSync.mockReset();
  getConfigMock.mockReset();
  vi.stubEnv("ENVIRONMENT", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const sampleVersionJson = {
  version: "v1.0.0-rc.21",
  commit: "abc123def456",
  shortCommit: "abc123d",
  tagger: "'Jane Doe'",
  branch: "v1.0.0-rc.21",
  buildDate: "2026-09-30T20:00:00.000Z",
  commitDate: "2026-09-30 15:00:00 -0300",
  buildTimestamp: 1790799222119,
  environment: "development",
  contents: '\'{"releaseNotes":"test"}\'',
};

describe("GET /api/version", () => {
  it("returns 404 without reading anything when showversioninfo is off", async () => {
    versionFileContains(sampleVersionJson);

    const res = await callRoute({ showversioninfo: false });

    expect(res.status).toBe(404);
    expect(mockedReadFileSync).not.toHaveBeenCalled();
  });

  it("returns everything when both flags are on", async () => {
    versionFileContains(sampleVersionJson);

    const res = await callRoute();
    const body = await res.json();

    expect(body).toEqual(sampleVersionJson);
  });

  it("leaves out commit, branch, tagger and environment when showsensitiveversioninfo is off", async () => {
    versionFileContains(sampleVersionJson);

    const res = await callRoute({
      showversioninfo: true,
      showsensitiveversioninfo: false,
    });
    const body = await res.json();

    expect(body).toEqual({
      version: "v1.0.0-rc.21",
      buildDate: "2026-09-30T20:00:00.000Z",
      commitDate: "2026-09-30 15:00:00 -0300",
      buildTimestamp: 1790799222119,
      contents: '\'{"releaseNotes":"test"}\'',
    });
  });

  it("uses the environment the container runs in, not the one it was built with", async () => {
    vi.stubEnv("ENVIRONMENT", "prod");
    versionFileContains(sampleVersionJson);

    const res = await callRoute();
    const body = await res.json();

    expect(body.environment).toBe("prod");
  });

  it("sets no-cache headers on the response", async () => {
    versionFileContains(sampleVersionJson);

    const res = await callRoute();

    expect(res.headers.get("Cache-Control")).toBe(
      "no-cache, no-store, must-revalidate",
    );
    expect(res.headers.get("Pragma")).toBe("no-cache");
  });

  it("falls back to live git-derived values when the file is missing outside production", async () => {
    mockedExistsSync.mockReturnValue(false);
    execSyncMock.mockImplementation((cmd: string) => {
      if (cmd.includes("describe --tags")) return "v9.9.9\n";
      if (cmd.includes("rev-parse HEAD")) return "fullsha123\n";
      if (cmd.includes("rev-parse --short")) return "fullsha1\n";
      if (cmd.includes("name-rev")) return "main\n";
      if (cmd.includes("log -1")) return "2026-09-30 10:00:00 -0300\n";
      if (cmd.includes("for-each-ref")) return "'Some Tagger'\n";
      if (cmd.includes("tag -l")) return "'{}'\n";
      return "";
    });

    const res = await callRoute();
    const body = await res.json();

    expect(body.version).toBe("v9.9.9");
    expect(body.commit).toBe("fullsha123");
    expect(body.branch).toBe("main");
  });

  it("cleans up the branch name git gives when building from a tag", async () => {
    mockedExistsSync.mockReturnValue(false);
    execSyncMock.mockImplementation((cmd: string) =>
      cmd.includes("name-rev") ? "tags/v9.9.9^0\n" : "ok\n",
    );

    const res = await callRoute();
    const body = await res.json();

    expect(body.branch).toBe("v9.9.9");
  });

  it("degrades a single failing git command to 'unknown' without failing the whole response", async () => {
    mockedExistsSync.mockReturnValue(false);
    execSyncMock.mockImplementation((cmd: string) => {
      if (cmd.includes("describe --tags")) return "v9.9.9\n";
      if (cmd.includes("name-rev")) {
        throw new Error("fatal: not a git repository");
      }
      return "ok\n";
    });

    const res = await callRoute();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.branch).toBe("unknown");
    expect(body.version).toBe("v9.9.9");
  });

  it("never runs git in production, just answers 404 when the file is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mockedExistsSync.mockReturnValue(false);

    const res = await callRoute();

    expect(res.status).toBe(404);
    expect(execSyncMock).not.toHaveBeenCalled();
  });

  it("returns 500 (not an unhandled throw) when version.json contains invalid JSON", async () => {
    mockedExistsSync.mockReturnValue(true);
    mockedReadFileSync.mockReturnValue("{ not valid json");

    const res = await callRoute();
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body.error).toBeTruthy();
  });
});
