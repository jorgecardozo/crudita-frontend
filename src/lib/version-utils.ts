/**
 * Pure functions that turn the raw VersionInfo served by GET /api/version
 * into what VersionBadge renders. Ported from
 * lupita-frontend/src/lib/utils/helpers.ts's version-related functions, with
 * one deliberate change: processVersionData parses the tag's contents
 * field with JSON.parse instead of lupita's new Function(...) eval.
 * Crudita's tags are already written as pure JSON by the create-tag skill
 * (releaseNotes/features/bugFixes/additionalInfo), so JSON.parse is
 * strictly safer and sufficient — no need to evaluate arbitrary strings as
 * JavaScript.
 */

/**
 * Raw shape written by scripts/generate-version.js to .version/version.json
 * at build time and served by GET /api/version. contents is
 * the tag message's raw text (still quoted/escaped exactly as
 * git tag -l --format=... prints it) — parsed by {@link processVersionData}.
 */
export interface VersionInfo {
  version: string;
  commit?: string;
  shortCommit?: string;
  tagger?: string;
  branch?: string;
  buildDate: string;
  commitDate: string;
  buildTimestamp: number;
  environment?: string;
  contents: string;
}

export interface ProcessedVersionData {
  version: string;
  commit: string;
  branch: string;
  date: string;
  environment: string;
  deployedBy: string;
  status: string;
  timeSinceBuild: string;
  releaseNotes: string;
  features: string[];
  bugFixes: string[];
  additionalInfo: string;
}

interface TagContents {
  releaseNotes?: string;
  features?: string[];
  bugFixes?: string[];
  additionalInfo?: string;
}

/**
 * git tag -l --format='%(contents)' prints the message wrapped in single
 * quotes with literal \n escapes (not real newlines) — strip both before
 * JSON.parse. Returns null (never throws) when raw is empty or isn't
 * valid JSON after cleanup, e.g. a legacy/lightweight tag with no message.
 */
function parseTagContents(raw: string | undefined): TagContents | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/(^'|'$)/g, "")
    .replace(/\\n/g, "\n")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

export function getVersionStatus(version: string): string {
  if (!version || version === "unknown") return "No disponible";
  if (version.toLowerCase().includes("rc")) return "release candidate";
  if (/^v?\d+\.\d+\.\d+$/.test(version)) return "stable";
  return "unstable";
}

const ENVIRONMENT_COLORS: Record<string, string> = {
  production: "border-green-300 bg-green-50 text-green-800",
  staging: "border-blue-300 bg-blue-50 text-blue-800",
  preproduction: "border-orange-300 bg-orange-50 text-orange-800",
  development: "border-purple-300 bg-purple-50 text-purple-800",
  dev: "border-purple-300 bg-purple-50 text-purple-800",
};

export function getEnvironmentColor(environment: string): string {
  return (
    ENVIRONMENT_COLORS[environment.toLowerCase()] ??
    "border-gray-300 bg-gray-50 text-gray-800"
  );
}

function formatTimeUnit(
  value: number,
  singular: string,
  plural: string,
): string {
  return `hace ${value} ${value === 1 ? singular : plural}`;
}

export function getTimeSinceBuild(buildDate: string): string {
  const buildTime = new Date(buildDate);
  if (Number.isNaN(buildTime.getTime())) return "fecha inválida";

  const diffMs = Date.now() - buildTime.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffDays / 365);

  if (diffYears > 0) return formatTimeUnit(diffYears, "año", "años");
  if (diffMonths > 0) return formatTimeUnit(diffMonths, "mes", "meses");
  if (diffDays > 0) return formatTimeUnit(diffDays, "día", "días");
  if (diffHours > 0) return formatTimeUnit(diffHours, "hora", "horas");
  if (diffMinutes > 0) return formatTimeUnit(diffMinutes, "minuto", "minutos");
  if (diffMs >= 0) return "hace menos de un minuto";
  return "fecha futura detectada";
}

export function formatFriendlyDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";
  return date.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Turns the raw VersionInfo from GET /api/version into display-ready data. */
export function processVersionData(raw: VersionInfo): ProcessedVersionData {
  const parsedContents = parseTagContents(raw.contents);
  const version = raw.version || "No disponible";

  return {
    version,
    commit: raw.shortCommit || raw.commit || "No disponible",
    branch: raw.branch || "No disponible",
    date: formatFriendlyDate(raw.commitDate || raw.buildDate || ""),
    environment: raw.environment || "No disponible",
    deployedBy: raw.tagger ? raw.tagger.replace(/'/g, "") : "No disponible",
    status: getVersionStatus(version),
    timeSinceBuild: raw.buildDate || new Date().toISOString(),
    releaseNotes: parsedContents?.releaseNotes ?? "",
    features: parsedContents?.features ?? [],
    bugFixes: parsedContents?.bugFixes ?? [],
    additionalInfo: parsedContents?.additionalInfo ?? "",
  };
}
