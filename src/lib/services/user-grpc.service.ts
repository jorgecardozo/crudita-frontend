// Libs
import { apiClient } from "@/lib/api-client";
import { getConfig } from "@/lib/config";
// Types
import type { PageDto, PageMetadata, UserGrpcDto } from "@/lib/types";
import { USER_GRPC_PAGE_SIZE } from "./user-grpc.constants";

/**
 * Fetches every page of a gRPC-backed user listing endpoint (/officers,
 * /supervisors, /managers, /grpc/users) and flattens them into a single array.
 *
 * These endpoints return a Spring Page<T> serialized with
 * spring.data.web.pageable.serialization-mode=VIA_DTO, i.e.
 * { content: [...], page: { size, number, total_elements, total_pages } } —
 * not a bare array. Reading content as UserGrpcDto[] directly causes
 * .map is not a function at runtime.
 */
/**
 * Normalizes the user_app_enabled flag from the gRPC user service, which may
 * arrive as true/1 (active) or false/0 (inactive).
 */
export function isUserEnabled(
  enabled: UserGrpcDto["user_app_enabled"],
): boolean {
  return enabled === true || enabled === 1;
}

function totalPagesOf(page: PageMetadata): number {
  return page.total_pages ?? page.totalPages ?? 1;
}

export async function fetchAllUserGrpc(
  endpoint: string,
  options: {
    roles?: string;
    userAppEnabled?: boolean;
    tags?: string[];
    revalidate?: number;
  } = {},
): Promise<UserGrpcDto[]> {
  // The backend forwards appCode (and roles/userAppEnabled when given) to
  // the gRPC user service, which rejects the call with INVALID_ARGUMENT when
  // app_code is missing ("app_code is required"). Roles expected by the gRPC
  // user service: OFICIAL, SUPERVISOR, MANAGER.
  const { applicationCode } = await getConfig();
  const params = `appCode=${encodeURIComponent(applicationCode)}${
    options.roles ? `&roles=${encodeURIComponent(options.roles)}` : ""
  }${
    options.userAppEnabled !== undefined
      ? `&userAppEnabled=${options.userAppEnabled}`
      : ""
  }`;

  const first = await apiClient<PageDto<UserGrpcDto>>(
    `${endpoint}?${params}&page=0&size=${USER_GRPC_PAGE_SIZE}`,
    options,
  );
  const totalPages = totalPagesOf(first.page);
  if (totalPages <= 1) return first.content;

  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      apiClient<PageDto<UserGrpcDto>>(
        `${endpoint}?${params}&page=${i + 1}&size=${USER_GRPC_PAGE_SIZE}`,
        options,
      ),
    ),
  );
  return [...first.content, ...rest.flatMap((p) => p.content)];
}
