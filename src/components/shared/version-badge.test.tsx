// @vitest-environment happy-dom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VersionBadge } from "./version-badge";

function mockFetchVersion(body: Record<string, unknown>, ok = true) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok,
      json: async () => body,
    }),
  );
}

const baseVersion = {
  version: "v1.0.0-rc.21",
  commit: "abc123def456",
  shortCommit: "abc123d",
  tagger: "'Jane Doe'",
  branch: "main",
  buildDate: new Date().toISOString(),
  commitDate: "2026-09-30 15:00:00 -0300",
  buildTimestamp: Date.now(),
  environment: "dev",
  contents: "",
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("VersionBadge", () => {
  it("renders nothing when showVersionInfo is false, regardless of the fetch", async () => {
    mockFetchVersion(baseVersion);

    render(
      <VersionBadge showVersionInfo={false} showSensitiveVersionInfo={false} />,
    );

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByText("v1.0.0-rc.21")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("renders nothing when the version route answers with an error", async () => {
    mockFetchVersion(
      { error: "No se pudo obtener información de versión" },
      false,
    );

    render(
      <VersionBadge showVersionInfo={true} showSensitiveVersionInfo={false} />,
    );

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByText("No disponible")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders the floating badge with the version text once the fetch resolves", async () => {
    mockFetchVersion(baseVersion);

    render(
      <VersionBadge showVersionInfo={true} showSensitiveVersionInfo={false} />,
    );

    await waitFor(() => {
      expect(screen.getByText("v1.0.0-rc.21")).toBeTruthy();
    });
  });

  it("opens the modal on click, showing version/date/status but not branch/commit/environment/deployed-by when showSensitiveVersionInfo is false", async () => {
    mockFetchVersion(baseVersion);

    render(
      <VersionBadge showVersionInfo={true} showSensitiveVersionInfo={false} />,
    );

    await waitFor(() => screen.getByText("v1.0.0-rc.21"));
    await userEvent.click(screen.getByText("v1.0.0-rc.21"));

    expect(screen.getByText("Información de Versión")).toBeTruthy();
    expect(screen.queryByText("Branch:")).toBeNull();
    expect(screen.queryByText("Commit:")).toBeNull();
    expect(screen.queryByText("Entorno:")).toBeNull();
    expect(screen.queryByText("Desplegado por:")).toBeNull();
  });

  it("shows branch/commit/environment/deployed-by in the modal when showSensitiveVersionInfo is true", async () => {
    mockFetchVersion(baseVersion);

    render(
      <VersionBadge showVersionInfo={true} showSensitiveVersionInfo={true} />,
    );

    await waitFor(() => screen.getByText("v1.0.0-rc.21"));
    await userEvent.click(screen.getByText("v1.0.0-rc.21"));

    expect(screen.getByText("Branch:")).toBeTruthy();
    expect(screen.getByText("main")).toBeTruthy();
    expect(screen.getByText("Commit:")).toBeTruthy();
    expect(screen.getByText("Desplegado por:")).toBeTruthy();
    expect(screen.getByText("Jane Doe")).toBeTruthy();
  });

  it("shows the release notes / features / bug fixes / additional info sections only when present", async () => {
    mockFetchVersion({
      ...baseVersion,
      contents: JSON.stringify({
        releaseNotes: "Nota de release",
        features: ["Feature uno"],
        bugFixes: ["Fix uno"],
        additionalInfo: "Info extra",
      }),
    });

    render(
      <VersionBadge showVersionInfo={true} showSensitiveVersionInfo={false} />,
    );

    await waitFor(() => screen.getByText("v1.0.0-rc.21"));
    await userEvent.click(screen.getByText("v1.0.0-rc.21"));

    expect(screen.getByText("Nota de release")).toBeTruthy();
    expect(screen.getByText("Nuevas Funcionalidades")).toBeTruthy();
    expect(screen.getByText("• Feature uno")).toBeTruthy();
    expect(screen.getByText("Correcciones")).toBeTruthy();
    expect(screen.getByText("• Fix uno")).toBeTruthy();
    expect(screen.getByText("Información Adicional")).toBeTruthy();
    expect(screen.getByText("Info extra")).toBeTruthy();
  });

  it("hides the release-notes/features/bugFixes/additionalInfo sections when contents is empty", async () => {
    mockFetchVersion(baseVersion);

    render(
      <VersionBadge showVersionInfo={true} showSensitiveVersionInfo={false} />,
    );

    await waitFor(() => screen.getByText("v1.0.0-rc.21"));
    await userEvent.click(screen.getByText("v1.0.0-rc.21"));

    expect(screen.queryByText("Notas de la Versión")).toBeNull();
    expect(screen.queryByText("Nuevas Funcionalidades")).toBeNull();
    expect(screen.queryByText("Correcciones")).toBeNull();
    expect(screen.queryByText("Información Adicional")).toBeNull();
  });
});
