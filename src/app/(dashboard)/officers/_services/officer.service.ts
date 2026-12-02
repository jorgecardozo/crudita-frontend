// Libs
import { apiClient } from "@/lib/api-client";
import { logger } from "@/lib/logger";
import { USER_GRPC_ROLE_OFFICER } from "@/lib/services/user-grpc.constants";
import {
  fetchAllUserGrpc,
  isUserEnabled,
} from "@/lib/services/user-grpc.service";

// Types
import type {
  AssignmentRequest,
  OfficerRow,
  PointOfSaleAssignmentDto,
  UserGrpcDto,
  UserRelationDto,
} from "@/lib/types";

export async function fetchOfficers(
  userAppEnabled?: boolean,
): Promise<UserGrpcDto[]> {
  return fetchAllUserGrpc("/officers", {
    roles: USER_GRPC_ROLE_OFFICER,
    userAppEnabled,
    tags: ["officers"],
    revalidate: 60,
  });
}

export async function fetchOfficerById(
  officerId: string,
): Promise<UserGrpcDto | null> {
  const officers = await fetchOfficers();
  return officers.find((officer) => officer.id === officerId) ?? null;
}

export async function fetchOfficerSupervisors(
  officerId: string,
): Promise<UserRelationDto[]> {
  return apiClient<UserRelationDto[]>(
    `/assignments/officers/${officerId}/supervisors`,
    { tags: ["officer-supervisors", `officer-${officerId}-supervisors`] },
  );
}

export async function fetchOfficerPointsOfSale(
  officerId: string,
): Promise<PointOfSaleAssignmentDto[]> {
  return apiClient<PointOfSaleAssignmentDto[]>(
    `/assignments/officers/${officerId}/points-of-sale`,
    { tags: [`officer-${officerId}-points-of-sale`] },
  );
}

export async function assignSupervisorToOfficer(
  supervisorId: number,
  request: AssignmentRequest,
): Promise<UserRelationDto> {
  return apiClient<UserRelationDto>(
    `/assignments/supervisors/${supervisorId}/officers`,
    { method: "POST", body: request },
  );
}

/**
 * Fetch every supervisor-assignment change across EVERY officer — the
 * "Historial de Supervisores" global view. There's no backend endpoint for
 * this directly (only per-officer: /assignments/officers/:id/supervisors),
 * so this fans out the same way getOfficersWithSupervisor already does:
 * fetch all officers, then each one's relation history in parallel.
 */
export async function fetchAllOfficerSupervisorHistory(): Promise<
  UserRelationDto[]
> {
  const officers = await fetchOfficers();
  const histories = await Promise.all(
    officers.map(async (officer) => {
      try {
        return await fetchOfficerSupervisors(officer.id);
      } catch {
        logger.warn("OFFICER_SUPERVISOR_HISTORY_FETCH_FAILED", {
          officerId: officer.id,
        });
        return [];
      }
    }),
  );
  return histories
    .flat()
    .sort((a, b) => b.start_date.localeCompare(a.start_date));
}

/**
 * Fetch all officers enriched with their current supervisor name.
 */
export async function getOfficersWithSupervisor(
  userAppEnabled?: boolean,
): Promise<OfficerRow[]> {
  const officers = await fetchOfficers(userAppEnabled);

  const enriched = await Promise.all(
    officers.map(async (off) => {
      let supervisorName = "—";
      let effectiveDate: string | null = null;
      let currentSupervisorId: string | null = null;
      try {
        const assignments = await fetchOfficerSupervisors(off.id);
        // Find the current (active) assignment — no end_date
        const current = assignments.find((a) => !a.end_date);
        const supervisor = current?.related_user ?? current?.user;
        if (current) {
          effectiveDate = current.start_date;
          currentSupervisorId = current.related_user?.id ?? null;
        }
        if (supervisor) {
          supervisorName = `${supervisor.last_name}, ${supervisor.first_name}`;
        }
      } catch {
        logger.warn("OFFICER_SUPERVISORS_FETCH_FAILED", { officerId: off.id });
      }

      return {
        id: off.id,
        cuitl: off.cuitl,
        legajo: off.legajo,
        lastName: off.last_name,
        firstName: off.first_name,
        status: off.status,
        enabled: isUserEnabled(off.user_app_enabled),
        supervisorName,
        effectiveDate,
        currentSupervisorId,
      } satisfies OfficerRow;
    }),
  );

  return enriched;
}
