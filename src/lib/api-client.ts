
// ──────────────────────────────────────
// API Client — Base HTTP helper for BFF services
// ──────────────────────────────────────
const API_URL = process.env.BACKEND_API_URL ?? "";
const SERVICE_TOKEN = process.env.BACKEND_SERVICE_TOKEN ?? "";
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
interface FetchOptions {
  method?: HttpMethod;
  body?: unknown;
  tags?: string[];
  revalidate?: number;
}
export async function apiClient<T>(
  endpoint: string,
  options: FetchOptions = {},
): Promise<T> {
  const { method = "GET", body, tags, revalidate } = options;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${SERVICE_TOKEN}`,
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



