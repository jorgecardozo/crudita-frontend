import { afterEach, describe, expect, it, vi } from "vitest";
import { AUTH_COOKIE_NAME } from "./cookie";

/** Builds a syntactically valid (unsigned) JWT carrying the given payload. */
function fakeJwt(payload: unknown): string {
  const header = Buffer.from(JSON.stringify({ alg: "none" })).toString(
    "base64url",
  );
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.signature`;
}

/** Mocks next/headers' cookies() to return the given cookie value. */
function mockCookieValue(value: string | undefined) {
  vi.doMock("next/headers", () => ({
    cookies: vi.fn().mockResolvedValue({
      get: (name: string) =>
        name === AUTH_COOKIE_NAME && value !== undefined
          ? { value }
          : undefined,
    }),
  }));
}

afterEach(() => {
  vi.resetModules();
  vi.doUnmock("next/headers");
});

describe("getSessionUser", () => {
  it("returns null when there is no auth cookie", async () => {
    mockCookieValue(undefined);
    const { getSessionUser } = await import("./session");

    await expect(getSessionUser()).resolves.toBeNull();
  });

  it("returns null when the token is malformed", async () => {
    mockCookieValue("not-a-jwt");
    const { getSessionUser } = await import("./session");

    await expect(getSessionUser()).resolves.toBeNull();
  });

  it("reads the name claim as-is (already 'given_name family_name')", async () => {
    mockCookieValue(fakeJwt({ name: "Jorge Cardozo", email: "j@example.com" }));
    const { getSessionUser } = await import("./session");

    await expect(getSessionUser()).resolves.toEqual({
      name: "Jorge Cardozo",
      email: "j@example.com",
    });
  });

  it("falls back to given_name + family_name when name is absent", async () => {
    mockCookieValue(fakeJwt({ given_name: "Jorge", family_name: "Cardozo" }));
    const { getSessionUser } = await import("./session");

    await expect(getSessionUser()).resolves.toEqual({
      name: "Jorge Cardozo",
      email: undefined,
    });
  });

  it("falls back to a placeholder when no name claim is present at all", async () => {
    mockCookieValue(fakeJwt({ email: "j@example.com" }));
    const { getSessionUser } = await import("./session");

    await expect(getSessionUser()).resolves.toEqual({
      name: "Usuario",
      email: "j@example.com",
    });
  });
});
