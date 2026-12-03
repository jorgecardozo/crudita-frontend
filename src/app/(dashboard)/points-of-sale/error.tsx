"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/design-system/button";
import { Card } from "@/components/design-system/card";
import { Typography } from "@/components/design-system/typography";

export default function PointsOfSaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="flex flex-col items-center justify-center gap-4 border-destructive/20 bg-destructive/10 p-8 text-center">
      <AlertTriangle className="h-10 w-10 text-destructive" />
      <div>
        <Typography variant="h3" className="text-destructive">
          Error al cargar puntos de venta
        </Typography>
        <Typography variant="body1" className="mt-1 text-destructive">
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
    </Card>
  );
}
