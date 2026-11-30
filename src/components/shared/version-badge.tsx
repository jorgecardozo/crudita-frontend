"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getEnvironmentColor,
  getTimeSinceBuild,
  type ProcessedVersionData,
  processVersionData,
  type VersionInfo,
} from "@/lib/version-utils";

interface VersionBadgeProps {
  /** AppConfig FrontFeatureFlags -> showversioninfo. */
  showVersionInfo: boolean;
  /** AppConfig FrontFeatureFlags -> showsensitiveversioninfo. */
  showSensitiveVersionInfo: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  stable: "Estable",
  "release candidate": "Release Candidate",
  unstable: "Inestable",
};

const STATUS_COLORS: Record<string, string> = {
  stable: "border-green-300 bg-green-50 text-green-800",
  "release candidate": "border-yellow-300 bg-yellow-50 text-yellow-800",
  unstable: "border-red-300 bg-red-50 text-red-800",
};

/**
 * Floating badge (bottom-right) showing the deployed version tag; opens a
 * modal with release notes and deploy metadata on click. Ported from
 * lupita-frontend's components/Version. Mounted once in the root layout so
 * it's visible everywhere (auth and dashboard alike) — see
 * src/app/layout.tsx.
 *
 * Gated by two AppConfig flags, read server-side and passed down as props
 * (getConfig() is server-only): showVersionInfo controls whether the
 * badge/modal exist at all; showSensitiveVersionInfo additionally controls
 * whether branch/commit/environment/deployed-by show in the modal — release
 * notes and the version tag itself are not considered sensitive.
 */
export function VersionBadge({
  showVersionInfo,
  showSensitiveVersionInfo,
}: VersionBadgeProps) {
  const [version, setVersion] = useState<ProcessedVersionData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!showVersionInfo) return;

    let cancelled = false;
    fetch("/api/version")
      .then((res) => (res.ok ? res.json() : null))
      .then((raw: VersionInfo | null) => {
        if (!cancelled && raw) setVersion(processVersionData(raw));
      })
      .catch(() => {
        // Version info is a nice-to-have, never worth surfacing an error for.
      });

    return () => {
      cancelled = true;
    };
  }, [showVersionInfo]);

  if (!showVersionInfo || !version) return null;

  const hasReleaseNotes = version.releaseNotes.trim() !== "";
  const hasFeatures = version.features.length > 0;
  const hasBugFixes = version.bugFixes.length > 0;
  const hasAdditionalInfo = version.additionalInfo.trim() !== "";
  const statusLabel = STATUS_LABELS[version.status] ?? version.status;
  const statusColor =
    STATUS_COLORS[version.status] ?? "border-gray-300 bg-gray-50 text-gray-800";

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 rounded-lg bg-black px-2 py-1 text-xs font-bold text-white shadow-lg hover:bg-white hover:text-black"
      >
        {version.version}
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[80vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <DialogTitle>Información de Versión</DialogTitle>
              <span className="rounded-lg bg-black px-2 py-1 text-xs text-white">
                {version.version}
              </span>
            </div>
          </DialogHeader>

          <div className="rounded-lg border border-green-300 bg-green-50 p-3">
            <p className="text-xs text-green-800">
              Sistema funcionando correctamente. Última verificación:{" "}
              {getTimeSinceBuild(version.timeSinceBuild)}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-900">
                Información Técnica
              </p>
              <dl className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-black">Versión:</dt>
                  <dd className="rounded border border-gray-300 px-2 py-0.5">
                    {version.version}
                  </dd>
                </div>
                {showSensitiveVersionInfo && (
                  <>
                    <div className="flex items-center justify-between">
                      <dt className="text-black">Branch:</dt>
                      <dd className="rounded bg-gray-200 px-2 py-0.5">
                        {version.branch}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-black">Commit:</dt>
                      <dd className="rounded bg-gray-200 px-2 py-0.5">
                        {version.commit}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-900">
                Información de Despliegue
              </p>
              <dl className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-black">Fecha:</dt>
                  <dd className="text-black">{version.date}</dd>
                </div>
                {showSensitiveVersionInfo && (
                  <>
                    <div className="flex items-center justify-between">
                      <dt className="text-black">Entorno:</dt>
                      <dd
                        className={`rounded-lg border px-2 py-0.5 font-bold ${getEnvironmentColor(version.environment)}`}
                      >
                        {version.environment.charAt(0).toUpperCase() +
                          version.environment.slice(1)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-black">Desplegado por:</dt>
                      <dd className="text-black">{version.deployedBy}</dd>
                    </div>
                  </>
                )}
                <div className="flex items-center justify-between">
                  <dt className="text-black">Estado:</dt>
                  <dd
                    className={`rounded-lg border px-2 py-0.5 font-bold ${statusColor}`}
                  >
                    {statusLabel}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {hasReleaseNotes && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm font-semibold text-gray-900">
                Notas de la Versión
              </p>
              <p className="rounded-lg bg-gray-100 p-3 text-xs text-black">
                {version.releaseNotes}
              </p>
            </div>
          )}

          {(hasFeatures || hasBugFixes) && (
            <div
              className={`grid grid-cols-1 gap-4 border-t pt-3 ${hasFeatures && hasBugFixes ? "sm:grid-cols-2" : ""}`}
            >
              {hasFeatures && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-900">
                    Nuevas Funcionalidades
                  </p>
                  <ul className="space-y-1.5 text-xs text-black">
                    {version.features.map((feature) => (
                      <li key={feature}>• {feature}</li>
                    ))}
                  </ul>
                </div>
              )}
              {hasBugFixes && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-900">
                    Correcciones
                  </p>
                  <ul className="space-y-1.5 text-xs text-black">
                    {version.bugFixes.map((fix) => (
                      <li key={fix}>• {fix}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {hasAdditionalInfo && (
            <div className="space-y-1 rounded-lg bg-blue-50 p-3 border-t">
              <p className="text-sm font-bold text-blue-800">
                Información Adicional
              </p>
              <p className="text-xs text-blue-700">{version.additionalInfo}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
