// Libs
import { apiClient } from "@/lib/api-client";
import { USER_GRPC_ROLE_MANAGER } from "@/lib/services/user-grpc.constants";
import { fetchAllUserGrpc } from "@/lib/services/user-grpc.service";

// Types
import type {
  AssignmentRequest,
  UserGrpcDto,
  UserRelationDto,
} from "@/lib/types";

export async function fetchManagers(): Promise<UserGrpcDto[]> {
  return fetchAllUserGrpc("/managers", {
    roles: USER_GRPC_ROLE_MANAGER,
    tags: ["managers"],
    revalidate: 120,
  });
}

export async function fetchManagerSupervisors(
  managerId: string,
): Promise<UserRelationDto[]> {
  return apiClient<UserRelationDto[]>(
    `/assignments/managers/${managerId}/supervisors`,
    { tags: [`manager-${managerId}-supervisors`] },
  );
}

export async function assignSupervisorToManager(
  managerId: number,
  request: AssignmentRequest,
): Promise<UserRelationDto> {
  return apiClient<UserRelationDto>(
    `/assignments/managers/${managerId}/supervisors`,
    { method: "POST", body: request },
  );
}
