import { describe, expect, it } from "vitest";

import { ApiError } from "./api-error";

describe("ApiError", () => {
  it("carries the message and status", () => {
    const err = new ApiError("Boom", 500);
    expect(err.message).toBe("Boom");
    expect(err.status).toBe(500);
    expect(err.name).toBe("ApiError");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
  });

  describe("status-code getters", () => {
    it("isPermissionError is true only for 403", () => {
      expect(new ApiError("x", 403).isPermissionError).toBe(true);
      expect(new ApiError("x", 401).isPermissionError).toBe(false);
      expect(new ApiError("x", 404).isPermissionError).toBe(false);
      expect(new ApiError("x", 500).isPermissionError).toBe(false);
    });

    it("isNotFound is true only for 404", () => {
      expect(new ApiError("x", 404).isNotFound).toBe(true);
      expect(new ApiError("x", 403).isNotFound).toBe(false);
      expect(new ApiError("x", 500).isNotFound).toBe(false);
    });

    it("isUnauthorized is true only for 401", () => {
      expect(new ApiError("x", 401).isUnauthorized).toBe(true);
      expect(new ApiError("x", 403).isUnauthorized).toBe(false);
      expect(new ApiError("x", 500).isUnauthorized).toBe(false);
    });
  });

  describe("isRetryable", () => {
    it("returns true for status 0 (network/timeout sentinel)", () => {
      expect(new ApiError("timeout", 0).isRetryable).toBe(true);
    });

    it("returns true for 5xx server errors", () => {
      expect(new ApiError("x", 500).isRetryable).toBe(true);
      expect(new ApiError("x", 502).isRetryable).toBe(true);
      expect(new ApiError("x", 503).isRetryable).toBe(true);
      expect(new ApiError("x", 504).isRetryable).toBe(true);
      expect(new ApiError("x", 599).isRetryable).toBe(true);
    });

    it("returns false for 4xx client errors", () => {
      expect(new ApiError("x", 400).isRetryable).toBe(false);
      expect(new ApiError("x", 401).isRetryable).toBe(false);
      expect(new ApiError("x", 403).isRetryable).toBe(false);
      expect(new ApiError("x", 404).isRetryable).toBe(false);
      expect(new ApiError("x", 422).isRetryable).toBe(false);
      expect(new ApiError("x", 499).isRetryable).toBe(false);
    });

    it("returns false for 2xx/3xx (shouldn't happen in practice but defined behavior)", () => {
      expect(new ApiError("x", 200).isRetryable).toBe(false);
      expect(new ApiError("x", 307).isRetryable).toBe(false);
    });
  });
});
