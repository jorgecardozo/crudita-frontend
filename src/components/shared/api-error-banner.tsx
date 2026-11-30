"use client";

import { AlertTriangle, Info, ShieldX } from "lucide-react";
import type { ActionErrorType } from "@/lib/types";

interface ApiErrorBannerProps {
  message: string;
  errorType?: ActionErrorType;
}

export function ApiErrorBanner({ message, errorType }: ApiErrorBannerProps) {
  if (errorType === "permission") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <ShieldX className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        <div>
          <p className="font-semibold">Acceso restringido</p>
          <p className="mt-1">{message}</p>
        </div>
      </div>
    );
  }

  if (errorType === "auth") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-500" />
        <div>
          <p className="font-semibold">Sesión expirada</p>
          <p className="mt-1">{message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
      <div>
        <p className="font-semibold">Error al comunicarse con el servidor</p>
        <p className="mt-1 font-mono text-xs break-all">{message}</p>
      </div>
    </div>
  );
}
