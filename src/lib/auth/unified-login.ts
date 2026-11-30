import type { AppRuntimeConfig } from "@/lib/config.types";

/**
 * Path on the Unified Login (LRU) portal that renders the sign-in screen.
 * The portal appends ?client_id&redirect_uri&application and, once the user
 * authenticates, redirects the browser back to redirect_uri with a ?code.
 */
const UNIFIED_LOGIN_SIGN_IN_PATH = "/v2/ingresar";

/**
 * Only the config fields the URL builder needs.
 * unifiedLoginUrl is the portal's (LRU's) domain; the rest are Crudita's own
 * identifiers presented to the portal.
 */
type UnifiedLoginConfig = Pick<
  AppRuntimeConfig,
  "unifiedLoginUrl" | "clientId" | "application" | "redirectUri"
>;

/**
 * Builds the Unified Login sign-in URL the browser is redirected to when
 * there is no active session.
 *
 * Result shape:
 * {unifiedLoginUrl}/v2/ingresar?client_id=<id>&redirect_uri=<encoded>&application=<app>
 *
 * The redirect_uri is stored un-encoded in config and encoded here via
 * URLSearchParams (so config holds a readable URL, not %3A%2F%2F…).
 *
 * @returns The fully-formed URL, or null when any required value
 *   (portal URL, client id, or redirect uri) is missing — the caller falls
 *   back to the "sign-in required" screen instead of redirecting nowhere.
 */
export function buildUnifiedLoginUrl(
  config: UnifiedLoginConfig,
): string | null {
  const { unifiedLoginUrl, clientId, redirectUri, application } = config;

  if (!unifiedLoginUrl || !clientId || !redirectUri) {
    return null;
  }

  // Strip any trailing slash so we don't produce a //v2/ingresar path.
  const base = unifiedLoginUrl.replace(/\/+$/, "");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    application: application,
  });

  return `${base}${UNIFIED_LOGIN_SIGN_IN_PATH}?${params.toString()}`;
}
