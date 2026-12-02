"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/design-system/button";
import { Typography } from "@/components/design-system/typography";

export default function PointsOfSaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-red-200 bg-red-50 p-8 text-center">
      <AlertTriangle className="h-10 w-10 text-red-500" />
      <div>
        <Typography variant="h3" className="text-red-800">
          Error al cargar puntos de venta
        </Typography>
        <Typography variant="body1" className="mt-1 text-red-600">
          {error.message}
        </Typography>
      </div>
      <Button
        variant="secondary-outline"
        size="sm"
        onClick={reset}
        className="gap-1.5"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reintentar
      </Button>
    </div>
  );
}
