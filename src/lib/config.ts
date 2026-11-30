import type {
  AppRuntimeConfig,
  FrontConfiguration,
  FrontConfigurationBFF,
  FrontFeatureFlags,
} from "./config.types";
import { logger } from "./logger";

/**
 * Runtime configuration resolver for Crudita.
 *
 * Reads configuration from AWS AppConfig at runtime (via the AppConfig Agent sidecar,
 * exposed over HTTP — same pattern as Lupita) and falls back to environment variables.
 * Resolution priority for every field is: process.env -> AppConfig -> default.
 *
 * Local development works without the agent: if DOCKER_URL is unset, the
 * resolver skips the fetch entirely and reads everything from process.env.
 *
 * The resolved config is cached in-process with a short TTL to avoid hitting the agent
 * on every apiClient call (several happen per render). Must be used server-side only.
 */

/** AppConfig profile identifiers. Must match what DevOps provisions in AppConfig. */
const PROFILE_CONFIGURATION = "FrontConfiguration";
const PROFILE_BFF = "FrontConfigurationBFF";
const PROFILE_FEATURE_FLAGS = "FrontFeatureFlags";

/** AppConfig application name (URL path segment), provisioned by DevOps. */
const DEFAULT_APPLICATION_NAME = "Crudita-cdk";
/** AppConfig environment (URL path segment). */
const DEFAULT_ENVIRONMENT = "dev";
/** Crudita's own application query param sent to the Unified Login portal. */
const DEFAULT_APPLICATION = "CRUDITA";
const DEFAULT_TTL_MS = 60_000;
/** Max time to wait for the AppConfig agent before falling back to env/defaults. */
const FETCH_TIMEOUT_MS = 2_000;

interface CacheEntry {
  value: AppRuntimeConfig;
  expiresAt: number;
}

let cache: CacheEntry | null = null;
/** In-flight resolution, shared across concurrent callers to avoid a fetch stampede. */
let inflight: Promise<AppRuntimeConfig> | null = null;

/** Reads an env var, treating empty/whitespace-only values as absent (undefined). */
function env(key: string): string | undefined {
  const value = process.env[key];
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function parseBool(value: string | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  return value === "true";
}

function ttlMs(): number {
  const parsed = Number(env("APPCONFIG_TTL_MS"));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TTL_MS;
}

/**
 * Fetches a single AppConfig profile from the agent.
 * Returns null on any failure (network error, non-OK status, invalid JSON) — never throws.
 */
async function fetchProfile<T>(conf: string): Promise<T | null> {
  const agentUrl = env("DOCKER_URL");
  if (!agentUrl) return null;

  const application = env("APPLICATION_NAME") ?? DEFAULT_APPLICATION_NAME;
  const environment = env("ENVIRONMENT") ?? DEFAULT_ENVIRONMENT;
  const url = `${agentUrl}/applications/${application}/environments/${environment}/configurations/${conf}`;

  // Diagnostic (info-level, always emits): shows the exact URL hit against the
  // AppConfig agent so we can confirm the request is well-formed in CloudWatch.
  logger.info("CONFIG_APPCONFIG_FETCH_START", { profile: conf, url });

  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-cache",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      logger.error("CONFIG_APPCONFIG_FETCH_FAILED", {
        profile: conf,
        status: res.status,
      });
      return null;
    }
    const data = (await res.json()) as T;
    // Log ONLY the keys returned (never the values — the profile carries the
    // apiKey secret). Confirms whether the profile brought data and which keys.
    const keys =
      data && typeof data === "object" ? Object.keys(data) : ["<non-object>"];
    logger.info("CONFIG_APPCONFIG_FETCH_SUCCESS", {
      profile: conf,
      status: res.status,
      keys,
    });
    return data;
  } catch (error) {
    logger.error("CONFIG_APPCONFIG_FETCH_ERROR", { profile: conf, error });
    return null;
  }
}

/** Flattens the { [flag]: { enabled } } AppConfig shape to { [flag]: boolean }. */
function normalizeFlags(
  raw: FrontFeatureFlags | null,
): Record<string, boolean> {
  const flags: Record<string, boolean> = {};
  if (raw) {
    for (const [key, value] of Object.entries(raw)) {
      flags[key] = value?.enabled === true;
    }
  }
  // Env override for known flags (env wins over AppConfig).
  const devBypass = parseBool(env("ENABLE_DEV_BYPASS"));
  if (devBypass !== undefined) flags.enableDevBypass = devBypass;
  return flags;
}

/** Reports where a resolved value came from, for diagnostics. */
function sourceOf(
  envValue: string | undefined,
  appConfigValue: unknown,
): "env" | "appconfig" | "default" {
  if (envValue !== undefined) return "env";
  if (appConfigValue !== undefined && appConfigValue !== null)
    return "appconfig";
  return "default";
}

async function resolveConfig(): Promise<AppRuntimeConfig> {
  const hasAgent = Boolean(env("DOCKER_URL"));

  const [configuration, bff, featureFlags] = hasAgent
    ? await Promise.all([
        fetchProfile<FrontConfiguration>(PROFILE_CONFIGURATION),
        fetchProfile<FrontConfigurationBFF>(PROFILE_BFF),
        fetchProfile<FrontFeatureFlags>(PROFILE_FEATURE_FLAGS),
      ])
    : [null, null, null];

  // Resolved first so applicationCode can fall back to it below — both
  // identify Crudita as "CRUDITA" to different consumers (the portal vs.
  // LUPITA's token exchange), so there's no need for applicationCode to
  // carry its own separate hardcoded default in this codebase.
  const application =
    env("APPLICATION") ?? configuration?.application ?? DEFAULT_APPLICATION;

  const config: AppRuntimeConfig = {
    backendApiUrl: env("BACKEND_API_URL") ?? bff?.api ?? "",
    apiKey: env("BACKEND_API_KEY") ?? configuration?.apiKey ?? "",
    lupitaApi: env("LUPITA_API_URL") ?? bff?.lupitaApi,
    applicationCode:
      env("BACKEND_APPLICATION_CODE") ??
      configuration?.applicationCode ??
      application,
    unifiedLoginUrl: env("UNIFIED_LOGIN_URL") ?? configuration?.unifiedLoginUrl,
    clientId: env("CLIENT_ID") ?? configuration?.clientId,
    application,
    redirectUri: env("REDIRECT_URI") ?? configuration?.redirectUri,
    flags: normalizeFlags(featureFlags),
    debug: parseBool(env("DEBUG")) ?? bff?.debug ?? false,
    // Env-only (no AppConfig equivalent) — must never be true in a deployed
    // environment, so it's not resolvable from AppConfig at all.
    mockMode: parseBool(env("MOCK_MODE")) ?? false,
  };

  // Apply debug first so the source map below is visible when debug is on.
  logger.setDebug(config.debug);
  logger.debug("CONFIG_RESOLVED", {
    agent: hasAgent ? "on" : "off",
    backendApiUrl: sourceOf(env("BACKEND_API_URL"), bff?.api),
    apiKey: sourceOf(env("BACKEND_API_KEY"), configuration?.apiKey),
    lupitaApi: sourceOf(env("LUPITA_API_URL"), bff?.lupitaApi),
    // "default" here means it fell back to the resolved application value
    // below, not a hardcoded literal — see the comment above application.
    applicationCode: sourceOf(
      env("BACKEND_APPLICATION_CODE"),
      configuration?.applicationCode,
    ),
    unifiedLoginUrl: sourceOf(
      env("UNIFIED_LOGIN_URL"),
      configuration?.unifiedLoginUrl,
    ),
    clientId: sourceOf(env("CLIENT_ID"), configuration?.clientId),
    application: sourceOf(env("APPLICATION"), configuration?.application),
    redirectUri: sourceOf(env("REDIRECT_URI"), configuration?.redirectUri),
    debug: sourceOf(env("DEBUG"), bff?.debug),
  });

  return config;
}

/**
 * Returns the resolved runtime configuration, cached in-process for a short TTL.
 *
 * @param force - When true, bypasses the cache and re-resolves.
 */
export async function getConfig(force = false): Promise<AppRuntimeConfig> {
  const now = Date.now();
  if (!force && cache && cache.expiresAt > now) {
    logger.setDebug(cache.value.debug);
    return cache.value;
  }
  // Collapse a concurrent burst of cache misses into a single resolution.
  if (!force && inflight) return inflight;

  inflight = resolveConfig()
    .then((value) => {
      cache = { value, expiresAt: Date.now() + ttlMs() };
      return value;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Clears the in-process config cache. Primarily for tests and forced refreshes. */
export function clearConfigCache(): void {
  cache = null;
  inflight = null;
}
