
import { getAuthToken } from "./auth";

const API_URL = process.env.BACKEND_API_URL ?? "";
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
interface FetchOptions {
  method?: HttpMethod;
  body?: unknown;
  tags?: string[];
  revalidate?: number;
}

/**
 * Generic HTTP client for backend API calls.
 *
 * Reads the JWT from the auth cookie and attaches it as a Bearer token.
 * Supports Next.js cache tags and revalidation.
 * Must be called from a server-side context (Server Actions, Route Handlers).
 *
 * @param endpoint - API path (e.g. "/officers").
 * @param options  - HTTP method, body, cache tags, and revalidation config.
 * @returns The parsed JSON response typed as T.
 * @throws If no auth token is found or the API responds with a non-OK status.
 */
export async function apiClient<T>(
  endpoint: string,
  options: FetchOptions = {},
): Promise<T> {
  const token = await getAuthToken();
  if (!token) {
    throw new Error("Authentication required: no auth token found");
  }
  const { method = "GET", body, tags, revalidate } = options;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
  const fetchOptions: RequestInit & { next?: Record<string, unknown> } = {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  if (tags || revalidate !== undefined) {
    fetchOptions.next = {};
    if (tags) fetchOptions.next.tags = tags;
    if (revalidate !== undefined) fetchOptions.next.revalidate = revalidate;
  }
  // TODO: Remove this log after verifying auth works
  console.log(`[apiClient] ${method} ${endpoint} | Authorization: Bearer ${token}`);

  const res = await fetch(`${API_URL}${endpoint}`, fetchOptions);
  if (!res.ok) {
    const errorBody = await res.text().catch(() => "Unknown error");
    throw new Error(
      `API Error [${res.status}] ${method} ${endpoint}: ${errorBody}`,
    );
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}



