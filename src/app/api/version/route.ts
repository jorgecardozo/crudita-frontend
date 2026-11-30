// Libraries
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

// Libs
import { getConfig } from "@/lib/config";
import { logger } from "@/lib/logger";
import type { VersionInfo } from "@/lib/version-utils";

/**
 * Serves version/deploy metadata for the VersionBadge component.
 *
 * scripts/generate-version.js runs at build time (inside the Docker
 * builder stage, where .git and the checked-out tag are available) and
 * writes .version/version.json — this just reads that file back. Falls back
 * to computing the same shape live via git commands when the file doesn't
 * exist (local next dev without having run a build first); every
 * individual git command degrades to "unknown" on failure rather than
 * failing the whole response, mirroring generate-version.js's own
 * safeGitCommand.
 *
 * runtime = "nodejs" is required either way (fs/child_process aren't
 * available on the Edge Runtime). dynamic = "force-dynamic" — this reports
 * live deploy info and must never be statically cached.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VERSION_FILE = path.join(process.cwd(), ".version", "version.json");

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-cache, no-store, must-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function safeGitCommand(command: string, fallback = "unknown"): string {
  try {
    return execSync(command, {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();
  } catch {
    return fallback;
  }
}

function currentBranch(): string {
  return safeGitCommand("git name-rev --name-only HEAD")
    .split(/[~^]/)[0]
    .replace(/^(remotes\/origin\/|tags\/)/, "");
}

function buildFallbackVersionInfo(): VersionInfo {
  const version = safeGitCommand("git describe --tags --abbrev=0");
  return {
    version,
    commit: safeGitCommand("git rev-parse HEAD"),
    shortCommit: safeGitCommand("git rev-parse --short HEAD"),
    tagger: safeGitCommand(
      `git for-each-ref --format='%(taggername)' refs/tags/${version}`,
    ),
    branch: currentBranch(),
    buildDate: new Date().toISOString(),
    commitDate: safeGitCommand("git log -1 --format=%ci"),
    buildTimestamp: Date.now(),
    environment: process.env.ENVIRONMENT || "development",
    contents: safeGitCommand(`git tag -l --format='%(contents)' ${version}`),
  };
}

function readVersionInfo(): VersionInfo | null {
  if (fs.existsSync(VERSION_FILE)) {
    return JSON.parse(fs.readFileSync(VERSION_FILE, "utf8"));
  }
  if (process.env.NODE_ENV === "production") return null;
  return buildFallbackVersionInfo();
}

function publicFields(info: VersionInfo): VersionInfo {
  return {
    version: info.version,
    buildDate: info.buildDate,
    commitDate: info.commitDate,
    buildTimestamp: info.buildTimestamp,
    contents: info.contents,
  };
}

function notAvailable() {
  return NextResponse.json(
    { error: "No se pudo obtener información de versión" },
    { status: 404, headers: NO_CACHE_HEADERS },
  );
}

export async function GET() {
  try {
    const { flags } = await getConfig();
    if (flags.showversioninfo !== true) return notAvailable();

    const info = readVersionInfo();
    if (!info) return notAvailable();

    const withRuntimeEnvironment: VersionInfo = {
      ...info,
      environment: process.env.ENVIRONMENT || info.environment,
    };

    const body =
      flags.showsensitiveversioninfo === true
        ? withRuntimeEnvironment
        : publicFields(withRuntimeEnvironment);

    return NextResponse.json(body, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    logger.error("VERSION_ROUTE_FAILED", { error });
    return NextResponse.json(
      { error: "No se pudo obtener información de versión" },
      { status: 500 },
    );
  }
}
