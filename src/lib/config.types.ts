/**
 * Runtime configuration types for Crudita.
 *
 * Two layers of types live here:
 * 1. The raw AWS AppConfig profiles as returned by the AppConfig Agent (sidecar).
 * 2. The normalized {@link AppRuntimeConfig} consumed by the rest of the app.
 *
 * Naming of the profiles must match what DevOps provisions in AppConfig.
 * Keep the profile identifiers centralized in config.ts.
 */

/**
 * AppConfig profile with the core backend configuration.
 * Profile name in AppConfig: FrontConfiguration (analogous to Lupita's LupitaFrontConfiguration).
 * All fields optional — the agent may not expose every key, and env vars take precedence.
 */
export interface FrontConfiguration {
  apiKey?: string;
  applicationCode?: string;
  /** Base URL of the Unified Login (LRU) sign-in portal the browser is sent to. */
  unifiedLoginUrl?: string;
  /** Crudita's own OAuth client_id presented to the Unified Login portal. */
  clientId?: string;
  /** Crudita's own application query param sent to the portal (defaults to "CRUDITA"). */
  application?: string;
  /** Crudita's own redirect_uri the portal returns to with the ?code (raw, un-encoded). */
  redirectUri?: string;
}

/**
 * AppConfig profile with backend/BFF parameters.
 * Profile name in AppConfig: FrontConfigurationBFF.
 * api is the base URL of the Crudita backend; lupitaApi is the base URL
 * of the LUPITA (Unified Login) API — grouped here because both are
 * server-side API endpoints the BFF calls, even though they're different
 * upstream services (see lib/auth/auth.service.ts).
 */
export interface FrontConfigurationBFF {
  api?: string;
  lupitaApi?: string;
  debug?: boolean;
}

/**
 * AppConfig feature-flags profile.
 * Profile name in AppConfig: FrontFeatureFlags.
 * Each flag follows the { enabled: boolean } shape used across the Lupita ecosystem.
 */
export type FrontFeatureFlags = Record<string, { enabled?: boolean }>;

/**
 * Normalized runtime configuration consumed by the app (e.g. api-client.ts).
 *
 * Resolution priority for every field is: process.env -> AppConfig -> default.
 */
export interface AppRuntimeConfig {
  /** Base URL of the Crudita backend (includes /api/v1). */
  backendApiUrl: string;
  /** X-Api-Key header value required by the backend. */
  apiKey: string;
  /** Base URL of the LUPITA API (auth token exchange, see lib/auth/auth.service.ts). */
  lupitaApi?: string;
  /** Application code sent to LUPITA's token exchange (falls back to application if unset). */
  applicationCode: string;
  /** Base URL of the Unified Login (LRU) sign-in portal (browser-facing). */
  unifiedLoginUrl?: string;
  /** Crudita's own OAuth client_id presented to the Unified Login portal. */
  clientId?: string;
  /** Crudita's own application query param sent to the portal (defaults to "CRUDITA"). */
  application: string;
  /** Crudita's own redirect_uri the portal returns to with the ?code (raw, un-encoded). */
  redirectUri?: string;
  /** Feature flags flattened to { [flag]: boolean }. */
  flags: Record<string, boolean>;
  /** Whether verbose logging is enabled. */
  debug: boolean;
  /** When true, every entity service returns lib/mock-data.ts instead of calling the real backend. */
  mockMode: boolean;
}
