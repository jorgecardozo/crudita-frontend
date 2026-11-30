// scripts/generate-version.js
//
// Writes .version/version.json from git metadata (tag, commit, branch, tagger,
// dates) at build time. Ported from lupita-frontend/scripts/generate-version.js
// — unlike that version, this only writes .version/version.json (the one file
// src/app/api/version/route.ts actually reads; lupita also writes
// lib/version.json/lib/version.ts, but no consumer of those was found).
//
// Every individual git command goes through safeGitCommand(), which never
// throws — a failing command (e.g. .git missing from the build context,
// "dubious ownership", no tags yet) falls back to "unknown" for that field
// alone, instead of failing the whole build.
const fs = require("node:fs");
const path = require("node:path");
const { execSync } = require("node:child_process");

function safeGitCommand(command, fallback = "unknown") {
  try {
    return execSync(command, {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();
  } catch {
    return fallback;
  }
}

function getVersionInfo() {
  const version = safeGitCommand("git describe --tags --abbrev=0");
  const contents = safeGitCommand(
    git tag -l --format='%(contents)' ${version},
  );
  const commit = safeGitCommand("git rev-parse HEAD");
  const shortCommit = safeGitCommand("git rev-parse --short HEAD");
  const branch = safeGitCommand("git name-rev --name-only HEAD")
    .split(/[~^]/)[0]
    .replace(/^(remotes\/origin\/|tags\/)/, "");
  const commitDate = safeGitCommand("git log -1 --format=%ci");
  const tagger = safeGitCommand(
    git for-each-ref --format='%(taggername)' refs/tags/${version},
  );

  return {
    version,
    commit,
    shortCommit,
    tagger,
    branch,
    buildDate: new Date().toISOString(),
    commitDate,
    buildTimestamp: Date.now(),
    environment: process.env.ENVIRONMENT || "development",
    contents,
  };
}

function main() {
  const versionData = getVersionInfo();
  const versionJsonPath = path.join(process.cwd(), ".version", "version.json");

  try {
    fs.mkdirSync(path.dirname(versionJsonPath), { recursive: true });
    fs.writeFileSync(
      versionJsonPath,
      JSON.stringify(versionData, null, 2),
      "utf8",
    );
    console.log(version.json generado: ${versionJsonPath});
    console.log(
      `  version=${versionData.version} commit=${versionData.shortCommit} branch=${versionData.branch}`,
    );
  } catch (error) {
    console.error("Error escribiendo .version/version.json:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { getVersionInfo, main };
