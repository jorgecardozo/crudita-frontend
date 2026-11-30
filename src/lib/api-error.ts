/**
 * Domain error thrown by the API client (and other backend integrations such
 * as auth.service) when the backend responds with a non-OK status.
 *
 * Lives in its own module so consumers can import it without dragging the full
 * api-client.ts bundle — auth.service.ts does this to avoid a circular
 * dependency through the lib/auth barrel.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isPermissionError(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  /**
   * Whether the caller should consider retrying. True for 5xx and 0 (used as
   * a sentinel for network/timeout errors before the response is available),
   * false for 4xx. The decision is callsite-specific — this getter just
   * expresses the convention.
   */
  get isRetryable(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}
