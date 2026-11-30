import { describe, expect, it } from "vitest";
import {
  formatFriendlyDate,
  getEnvironmentColor,
  getTimeSinceBuild,
  getVersionStatus,
  processVersionData,
  type VersionInfo,
} from "./version-utils";

function buildRawVersion(overrides: Partial<VersionInfo> = {}): VersionInfo {
  return {
    version: "v1.0.0-rc.21",
    commit: "abc123def456",
    shortCommit: "abc123d",
    tagger: "'Jane Doe'",
    branch: "tags/v1.0.0-rc.21^0",
    buildDate: new Date().toISOString(),
    commitDate: "2026-09-30 15:00:00 -0300",
    buildTimestamp: Date.now(),
    environment: "dev",
    contents: "",
    ...overrides,
  };
}

describe("getVersionStatus", () => {
  it("returns 'release candidate' for a version containing 'rc'", () => {
    expect(getVersionStatus("v1.0.0-rc.21")).toBe("release candidate");
  });

  it("returns 'stable' for a plain vX.Y.Z version", () => {
    expect(getVersionStatus("v1.0.0")).toBe("stable");
  });

  it("returns 'unstable' for anything else", () => {
    expect(getVersionStatus("some-custom-build")).toBe("unstable");
  });

  it("returns 'No disponible' for an empty or 'unknown' version", () => {
    expect(getVersionStatus("")).toBe("No disponible");
    expect(getVersionStatus("unknown")).toBe("No disponible");
  });
});

describe("getEnvironmentColor", () => {
  it("returns the expected class string for known environments", () => {
    expect(getEnvironmentColor("production")).toContain("green");
    expect(getEnvironmentColor("staging")).toContain("blue");
    expect(getEnvironmentColor("dev")).toContain("purple");
  });

  it("returns a neutral default for an unknown environment", () => {
    expect(getEnvironmentColor("something-else")).toContain("gray");
  });
});

describe("getTimeSinceBuild", () => {
  it("returns a readable Spanish relative-time string for a recent date", () => {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    expect(getTimeSinceBuild(fiveMinutesAgo)).toBe("hace 5 minutos");
  });

  it("does not throw and returns a message for an invalid date string", () => {
    expect(() => getTimeSinceBuild("not-a-date")).not.toThrow();
    expect(getTimeSinceBuild("not-a-date")).toBe("fecha inválida");
  });
});

describe("formatFriendlyDate", () => {
  it("formats a valid ISO date string", () => {
    expect(formatFriendlyDate("2026-01-15T00:00:00.000Z")).toMatch(/2026/);
  });

  it("returns a fallback message for an invalid date", () => {
    expect(formatFriendlyDate("not-a-date")).toBe("Fecha no disponible");
  });
});

describe("processVersionData", () => {
  it("extracts releaseNotes/features/bugFixes/additionalInfo from a valid JSON tag contents", () => {
    const raw = buildRawVersion({
      contents:
        '\'{\\n  "releaseNotes": "Test release",\\n  "features": ["Feature A"],\\n  "bugFixes": ["Fix B"],\\n  "additionalInfo": "More info"\\n}\\n\'',
    });

    const result = processVersionData(raw);

    expect(result.releaseNotes).toBe("Test release");
    expect(result.features).toEqual(["Feature A"]);
    expect(result.bugFixes).toEqual(["Fix B"]);
    expect(result.additionalInfo).toBe("More info");
  });

  it("falls back to empty values when contents is missing, without throwing", () => {
    const raw = buildRawVersion({ contents: "" });

    const result = processVersionData(raw);

    expect(result.releaseNotes).toBe("");
    expect(result.features).toEqual([]);
    expect(result.bugFixes).toEqual([]);
    expect(result.additionalInfo).toBe("");
  });

  it("falls back to empty values when contents is not valid JSON, without throwing", () => {
    const raw = buildRawVersion({ contents: "'not valid json at all'" });

    expect(() => processVersionData(raw)).not.toThrow();
    const result = processVersionData(raw);
    expect(result.releaseNotes).toBe("");
  });

  it("strips surrounding quotes from the tagger field", () => {
    const raw = buildRawVersion({ tagger: "'Jane Doe'" });

    expect(processVersionData(raw).deployedBy).toBe("Jane Doe");
  });

  it("uses shortCommit over commit when both are present", () => {
    const raw = buildRawVersion({ commit: "fullsha", shortCommit: "short1" });

    expect(processVersionData(raw).commit).toBe("short1");
  });

  it("shows 'No disponible' for the fields the route leaves out", () => {
    const raw: VersionInfo = {
      version: "v1.0.0",
      buildDate: new Date().toISOString(),
      commitDate: "2026-09-30 15:00:00 -0300",
      buildTimestamp: Date.now(),
      contents: "",
    };

    const result = processVersionData(raw);

    expect(result.commit).toBe("No disponible");
    expect(result.branch).toBe("No disponible");
    expect(result.deployedBy).toBe("No disponible");
    expect(result.environment).toBe("No disponible");
  });
});
