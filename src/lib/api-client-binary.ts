// Libs
import { ApiError } from "./api-error";
import { getAuthToken } from "./auth/session";
import { getConfig } from "./config";
import { logger } from "./logger";

export async function apiClientBinary(endpoint: string): Promise<{
  data: ArrayBuffer;
  headers: Headers;
}> {
  const token = await getAuthToken();
  const { backendApiUrl, apiKey } = await getConfig();
  if (!token || !backendApiUrl) {
    throw new ApiError("No se pudo autenticar la solicitud del documento", 401);
  }

  let response: Response;
  try {
    response = await fetch(`${backendApiUrl}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Api-Key": apiKey,
      },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    logger.error("DOCUMENT_CONTENT_FETCH_FAILED", { endpoint, error });
    throw error;
  }

  if (!response.ok) {
    throw new ApiError("No se pudo obtener el documento", response.status);
  }

  return { data: await response.arrayBuffer(), headers: response.headers };
}
