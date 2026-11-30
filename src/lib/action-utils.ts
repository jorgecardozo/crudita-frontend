import { ApiError } from "./api-client";
import type { ActionErrorType } from "./types";

const FRIENDLY_MESSAGES: Record<string, string> = {
  permission:
    "No tiene permisos para acceder a este recurso. Contacte al administrador si cree que es un error.",
  auth: "Su sesión ha expirado. Por favor, vuelva a iniciar sesión.",
  "not-found": "El recurso solicitado no fue encontrado.",
};

export function buildErrorResult(
  error: unknown,
  fallbackMessage: string,
): { success: false; error: string; errorType?: ActionErrorType } {
  if (error instanceof ApiError) {
    let errorType: ActionErrorType = "server";

    if (error.isPermissionError) errorType = "permission";
    else if (error.isUnauthorized) errorType = "auth";
    else if (error.isNotFound) errorType = "not-found";

    const friendlyMsg = FRIENDLY_MESSAGES[errorType] ?? error.message;

    return { success: false, error: friendlyMsg, errorType };
  }

  const message = error instanceof Error ? error.message : fallbackMessage;
  return { success: false, error: message };
}
