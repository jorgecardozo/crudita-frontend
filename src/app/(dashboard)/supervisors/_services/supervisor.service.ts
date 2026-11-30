// Libs
import { apiClient } from "@/lib/api-client";
import { logger } from "@/lib/logger";
import { USER_GRPC_ROLE_SUPERVISOR } from "@/lib/services/user-grpc.constants";
import {
  fetchAllUserGrpc,
  isUserEnabled,
} from "@/lib/services/user-grpc.service";

// Types
import type { SupervisorRow, UserGrpcDto, UserRelationDto } from "@/lib/types";

export async function fetchSupervisors(
  userAppEnabled?: boolean,
): Promise<UserGrpcDto[]> {
  return fetchAllUserGrpc("/supervisors", {
    roles: USER_GRPC_ROLE_SUPERVISOR,
    userAppEnabled,
    tags: ["supervisors"],
    revalidate: 60,
  });
}

export async function fetchSupervisorManagers(
  supervisorId: string,
): Promise<UserRelationDto[]> {
  return apiClient<UserRelationDto[]>(
    `/assignments/supervisors/${supervisorId}/managers`,
    { tags: ["supervisor-managers", `supervisor-${supervisorId}-managers`] },
  );
}

/**
 * Fetch all supervisors, then batch-fetch each one's manager
 * assignment in parallel. The "current" manager is the one without an end_date.
 */
export async function getSupervisorsWithManager(
  userAppEnabled?: boolean,
): Promise<SupervisorRow[]> {
  const supervisors = await fetchSupervisors(userAppEnabled);

  const enriched = await Promise.all(
    supervisors.map(async (sup) => {
      let managerName = "—";
      try {
        const assignments = await fetchSupervisorManagers(sup.id);
        const current = assignments.find((a) => !a.end_date);
        const manager = current?.related_user ?? current?.user;
        if (manager) {
          managerName = `${manager.last_name}, ${manager.first_name}`;
        }
      } catch {
        logger.warn("SUPERVISOR_MANAGERS_FETCH_FAILED", {
          supervisorId: sup.id,
        });
      }

      return {
        id: sup.id,
        cuitl: sup.cuitl,
        legajo: sup.legajo,
        lastName: sup.last_name,
        firstName: sup.first_name,
        status: sup.status,
        enabled: isUserEnabled(sup.user_app_enabled),
        managerName,
      } satisfies SupervisorRow;
    }),
  );

  return enriched;
}
