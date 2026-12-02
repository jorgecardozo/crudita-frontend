"use client";

import { Alert } from "@/components/design-system/alert";
import { Typography } from "@/components/design-system/typography";
import type { ActionErrorType } from "@/lib/types";

interface ApiErrorBannerProps {
  message: string;
  errorType?: ActionErrorType;
}

export function ApiErrorBanner({ message, errorType }: ApiErrorBannerProps) {
  if (errorType === "permission") {
    return (
      <Alert severity="warning" title="Acceso restringido">
        {message}
      </Alert>
    );
  }

  if (errorType === "auth") {
    return (
      <Alert severity="info" title="Sesión expirada">
        {message}
      </Alert>
    );
  }

  return (
    <Alert severity="error" title="Error al comunicarse con el servidor">
      <Typography variant="body2" className="break-all font-mono text-inherit">
        {message}
      </Typography>
    </Alert>
  );
}
