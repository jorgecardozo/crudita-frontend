import { describe, expect, it } from "vitest";
import type { AppRuntimeConfig } from "@/lib/config.types";
import { buildUnifiedLoginUrl } from "./unified-login";

/** Minimal config with the Unified Login fields populated with dev-like values. */
function configWith(
  overrides: Partial<AppRuntimeConfig> = {},
): AppRuntimeConfig {
  return {
    backendApiUrl: "",
    apiKey: "",
    applicationCode: "CRUDITA",
    unifiedLoginUrl: "https://login-unificado-dev.sctecnologia.com.ar",
    clientId: "4l3dfueh1sol32oofl2n5d93ln",
    application: "CRUDITA",
    redirectUri: "https://crudita-dev.consumer.ar.corp",
    flags: {},
    debug: false,
    mockMode: false,
    ...overrides,
  };
}

describe("buildUnifiedLoginUrl", () => {
  it("builds the sign-in URL with the /v2/ingresar path and all params", () => {
    const url = buildUnifiedLoginUrl(configWith());

    expect(url).not.toBeNull();
    const parsed = new URL(url as string);
    expect(parsed.origin).toBe(
      "https://login-unificado-dev.sctecnologia.com.ar",
    );
    expect(parsed.pathname).toBe("/v2/ingresar");
    expect(parsed.searchParams.get("client_id")).toBe(
      "4l3dfueh1sol32oofl2n5d93ln",
    );
    expect(parsed.searchParams.get("application")).toBe("CRUDITA");
    // URL parses the encoded value back to the raw redirect uri.
    expect(parsed.searchParams.get("redirect_uri")).toBe(
      "https://crudita-dev.consumer.ar.corp",
    );
  });

  it("URL-encodes the redirect_uri in the raw query string", () => {
    const url = buildUnifiedLoginUrl(configWith()) as string;

    expect(url).toContain(
      "redirect_uri=https%3A%2F%2Fcrudita-dev.consumer.ar.corp",
    );
  });

  it("keeps the query param order: client_id, redirect_uri, application", () => {
    const url = buildUnifiedLoginUrl(configWith()) as string;
    const query = url.split("?")[1];

    expect(query.indexOf("client_id")).toBeLessThan(
      query.indexOf("redirect_uri"),
    );
    expect(query.indexOf("redirect_uri")).toBeLessThan(
      query.indexOf("application"),
    );
  });

  it("strips a trailing slash on the portal URL", () => {
    const url = buildUnifiedLoginUrl(
      configWith({
        unifiedLoginUrl: "https://login-unificado-dev.sctecnologia.com.ar/",
      }),
    ) as string;

    expect(url).toContain(".ar/v2/ingresar");
    expect(url).not.toContain("//v2/ingresar");
  });

  it("returns null when the portal URL is missing", () => {
    expect(
      buildUnifiedLoginUrl(configWith({ unifiedLoginUrl: undefined })),
    ).toBeNull();
  });

  it("returns null when the client_id is missing", () => {
    expect(
      buildUnifiedLoginUrl(configWith({ clientId: undefined })),
    ).toBeNull();
  });

  it("returns null when the redirect_uri is missing", () => {
    expect(
      buildUnifiedLoginUrl(configWith({ redirectUri: undefined })),
    ).toBeNull();
  });
});
