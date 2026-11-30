import { describe, expect, it } from "vitest";
import { decodeJwtPayload } from "./jwt";

/** Builds a syntactically valid (unsigned) JWT carrying the given payload. */
function fakeJwt(payload: unknown): string {
  const header = Buffer.from(JSON.stringify({ alg: "none" })).toString(
    "base64url",
  );
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.signature`;
}

describe("decodeJwtPayload", () => {
  it("decodes the payload segment of a well-formed JWT", () => {
    const token = fakeJwt({ name: "Jorge Cardozo", email: "j@example.com" });

    expect(decodeJwtPayload(token)).toEqual({
      name: "Jorge Cardozo",
      email: "j@example.com",
    });
  });

  it("returns null when the token does not have 3 segments", () => {
    expect(decodeJwtPayload("only.two")).toBeNull();
    expect(decodeJwtPayload("nosegments")).toBeNull();
  });

  it("returns null when the payload segment is not valid base64url JSON", () => {
    expect(decodeJwtPayload("header.not-json-!!!.signature")).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(decodeJwtPayload("")).toBeNull();
  });
});
