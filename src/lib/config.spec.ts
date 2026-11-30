import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// logger.ts never calls console.* directly (see its module doc) — mock
// it here so a real logger.* call from this server-side code doesn't
// trigger a real cloudwatch-logs.ts call (AWS SDK / local console fallback)
// as a side effect of these tests.
const loggerMock = vi.hoisted(() => ({
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  setDebug: vi.fn(),
}));
vi.mock("./logger", () => ({ logger: loggerMock }));

import { clearConfigCache, getConfig } from "./config";

const AGENT_URL = "http://localhost:2772";

function mockAgent(profiles: Record<string, unknown>) {
  const fetchMock = vi.fn(async (url: string, _options?: RequestInit) => {
    const conf = url.split("/configurations/")[1];
    const body = profiles[conf];
    if (body === undefined) {
      return {
        ok: false,
        status: 404,
        json: async () => ({}),
      } as unknown as Response;
    }
    return {
      ok: true,
      status: 200,
      json: async () => body,
    } as unknown as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  clearConfigCache();
  // Clean baseline: no env vars, no agent.
  vi.stubEnv("DOCKER_URL", "");
  vi.stubEnv("APPLICATION_NAME", "");
  vi.stubEnv("ENVIRONMENT", "");
  vi.stubEnv("BACKEND_API_URL", "");
  vi.stubEnv("BACKEND_API_KEY", "");
  vi.stubEnv("LUPITA_API_URL", "");
  vi.stubEnv("BACKEND_APPLICATION_CODE", "");
  vi.stubEnv("UNIFIED_LOGIN_URL", "");
  vi.stubEnv("CLIENT_ID", "");
  vi.stubEnv("APPLICATION", "");
  vi.stubEnv("REDIRECT_URI", "");
  vi.stubEnv("ENABLE_DEV_BYPASS", "");
  vi.stubEnv("DEBUG", "");
  vi.stubEnv("APPCONFIG_TTL_MS", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  clearConfigCache();
});

describe("getConfig — local mode (no agent)", () => {
  it("resolves from process.env and never calls fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BACKEND_API_URL", "http://local/api/v1");
    vi.stubEnv("BACKEND_API_KEY", "local-key");

    const config = await getConfig();

    expect(config.backendApiUrl).toBe("http://local/api/v1");
    expect(config.apiKey).toBe("local-key");
    expect(config.applicationCode).toBe("CRUDITA");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("getConfig — agent fallback", () => {
  it("falls back to AppConfig values when env vars are absent", async () => {
    mockAgent({
      FrontConfiguration: {
        apiKey: "appconfig-key",
        applicationCode: "CRUDITA_PROD",
      },
      FrontConfigurationBFF: {
        api: "http://backend/api/v1",
        debug: true,
      },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    const config = await getConfig();

    expect(config.backendApiUrl).toBe("http://backend/api/v1");
    expect(config.apiKey).toBe("appconfig-key");
    expect(config.applicationCode).toBe("CRUDITA_PROD");
    expect(config.debug).toBe(true);
  });

  it("resolves lupitaApi from FrontConfigurationBFF, not FrontConfiguration", async () => {
    // lupitaApi lives in FrontConfigurationBFF alongside api (both are
    // server-side API endpoints the BFF calls). A value placed on
    // FrontConfiguration instead must NOT be picked up.
    mockAgent({
      FrontConfiguration: { lupitaApi: "https://wrong-profile.example" },
      FrontConfigurationBFF: { lupitaApi: "https://lupita.example/api/v2" },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    const config = await getConfig();

    expect(config.lupitaApi).toBe("https://lupita.example/api/v2");
  });

  it("falls back applicationCode to the resolved application value, not a hardcoded literal", async () => {
    // Neither BACKEND_APPLICATION_CODE nor its AppConfig field is set, but
    // application IS set (via AppConfig) to something other than the
    // built-in "CRUDITA" default — applicationCode must follow it.
    mockAgent({
      FrontConfiguration: { application: "CRUDITA_STG" },
      FrontConfigurationBFF: {},
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    const config = await getConfig();

    expect(config.application).toBe("CRUDITA_STG");
    expect(config.applicationCode).toBe("CRUDITA_STG");
  });

  it("logs a source map showing appconfig vs env per field (debug on)", async () => {
    mockAgent({
      FrontConfiguration: { apiKey: "appconfig-key" },
      FrontConfigurationBFF: { api: "http://backend/api/v1", debug: true },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);
    vi.stubEnv("BACKEND_API_URL", "http://env/api/v1");

    await getConfig();

    expect(loggerMock.debug).toHaveBeenCalledWith(
      "CONFIG_RESOLVED",
      expect.objectContaining({
        agent: "on",
        backendApiUrl: "env",
        apiKey: "appconfig",
      }),
    );
  });

  it("prefers env vars over AppConfig values", async () => {
    mockAgent({
      FrontConfiguration: { apiKey: "appconfig-key" },
      FrontConfigurationBFF: { api: "http://backend/api/v1" },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);
    vi.stubEnv("BACKEND_API_URL", "http://env/api/v1");
    vi.stubEnv("BACKEND_API_KEY", "env-key");

    const config = await getConfig();

    expect(config.backendApiUrl).toBe("http://env/api/v1");
    expect(config.apiKey).toBe("env-key");
  });

  it("resolves the Unified Login domain + Crudita identifiers from AppConfig (CRUDITA default app)", async () => {
    mockAgent({
      FrontConfiguration: {
        unifiedLoginUrl: "https://lu-appconfig.example.com",
        clientId: "appconfig-client",
        redirectUri: "https://crudita-appconfig.example.com",
      },
      FrontConfigurationBFF: {},
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    const config = await getConfig();

    expect(config.unifiedLoginUrl).toBe("https://lu-appconfig.example.com");
    expect(config.clientId).toBe("appconfig-client");
    expect(config.redirectUri).toBe("https://crudita-appconfig.example.com");
    // application defaults to CRUDITA when neither env nor AppConfig provides it.
    expect(config.application).toBe("CRUDITA");
  });

  it("prefers env vars over AppConfig for the Unified Login / Crudita fields", async () => {
    mockAgent({
      FrontConfiguration: {
        unifiedLoginUrl: "https://lu-appconfig.example.com",
        application: "APPCONFIG_APP",
      },
      FrontConfigurationBFF: {},
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);
    vi.stubEnv("UNIFIED_LOGIN_URL", "https://lu-env.example.com");
    vi.stubEnv("APPLICATION", "ENV_APP");

    const config = await getConfig();

    expect(config.unifiedLoginUrl).toBe("https://lu-env.example.com");
    expect(config.application).toBe("ENV_APP");
  });

  it("normalizes feature flags to booleans", async () => {
    mockAgent({
      FrontConfiguration: {},
      FrontConfigurationBFF: {},
      FrontFeatureFlags: {
        someflag: { enabled: true },
        other: { enabled: false },
      },
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    const config = await getConfig();

    expect(config.flags).toEqual({ someflag: true, other: false });
  });

  it("applies ENABLE_DEV_BYPASS env override on top of AppConfig flags", async () => {
    mockAgent({
      FrontConfiguration: {},
      FrontConfigurationBFF: {},
      FrontFeatureFlags: { someflag: { enabled: true } },
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);
    vi.stubEnv("ENABLE_DEV_BYPASS", "true");

    const config = await getConfig();

    expect(config.flags.enableDevBypass).toBe(true);
    expect(config.flags.someflag).toBe(true);
  });

  it("does not throw and falls back to defaults when the agent errors", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("ECONNREFUSED");
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    const config = await getConfig();

    expect(config.backendApiUrl).toBe("");
    expect(config.apiKey).toBe("");
    expect(config.applicationCode).toBe("CRUDITA");
    expect(config.flags).toEqual({});
  });
});

describe("getConfig — caching", () => {
  it("fetches each profile once within the TTL", async () => {
    const fetchMock = mockAgent({
      FrontConfiguration: { apiKey: "k" },
      FrontConfigurationBFF: { api: "http://backend/api/v1" },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    await getConfig();
    await getConfig();

    // 3 profiles fetched exactly once, not twice.
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("re-fetches after the TTL expires", async () => {
    vi.useFakeTimers();
    const fetchMock = mockAgent({
      FrontConfiguration: { apiKey: "k" },
      FrontConfigurationBFF: { api: "http://backend/api/v1" },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);
    vi.stubEnv("APPCONFIG_TTL_MS", "1000");

    await getConfig();
    vi.advanceTimersByTime(1500);
    await getConfig();

    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it("collapses a concurrent cold-cache burst into a single resolution (no stampede)", async () => {
    const fetchMock = mockAgent({
      FrontConfiguration: { apiKey: "k" },
      FrontConfigurationBFF: { api: "http://backend/api/v1" },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    await Promise.all([getConfig(), getConfig(), getConfig()]);

    // 3 profiles fetched once total, not 3×3.
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("getConfig — agent fetch resilience", () => {
  it("passes an AbortSignal timeout to the agent fetch", async () => {
    const fetchMock = mockAgent({
      FrontConfiguration: { apiKey: "k" },
      FrontConfigurationBFF: { api: "http://backend/api/v1" },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    await getConfig();

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("falls back to defaults when a single profile returns non-OK", async () => {
    // FrontConfiguration omitted → agent responds 404 for it.
    mockAgent({
      FrontConfigurationBFF: { api: "http://backend/api/v1" },
      FrontFeatureFlags: {},
    });
    vi.stubEnv("DOCKER_URL", AGENT_URL);

    const config = await getConfig();

    expect(config.backendApiUrl).toBe("http://backend/api/v1");
    expect(config.apiKey).toBe("");
    expect(config.applicationCode).toBe("CRUDITA");
  });
});
