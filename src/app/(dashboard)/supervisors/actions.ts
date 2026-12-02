"use server";

// Server Actions — BFF layer for Supervisors

import { revalidatePath } from "next/cache";
import { buildErrorResult } from "@/lib/action-utils";
import { matchesUnifiedQuery } from "@/lib/search-utils";
import {
  assignSupervisorToManager,
  fetchManagers,
} from "@/lib/services/manager.service";
import { isUserEnabled } from "@/lib/services/user-grpc.service";
import { STATUS_FILTER_VALUES } from "@/lib/status-filter.constants";
import type { ActionResult, SupervisorRow } from "@/lib/types";
import {
  fetchSupervisors,
  getSupervisorsWithManager,
} from "./_services/supervisor.service";

export async function getSupervisorsAction(
  filters: Record<string, string | undefined>,
): Promise<ActionResult<SupervisorRow[]>> {
  try {
    const status = filters.status?.toUpperCase();
    const userAppEnabled =
      status === STATUS_FILTER_VALUES.ACTIVE
        ? true
        : status === STATUS_FILTER_VALUES.INACTIVE
          ? false
          : undefined;

    let data = await getSupervisorsWithManager(userAppEnabled);

    // Safety net: keep filtering by enabled client-side in case the deployed
    // backend does not yet honor the userAppEnabled param.
    if (userAppEnabled !== undefined) {
      data = data.filter((s) => s.enabled === userAppEnabled);
    }

    // Unified search: every word must match some field (accent/case-insensitive)
    data = data.filter((s) =>
      matchesUnifiedQuery(
        [s.lastName, s.firstName, s.legajo, s.managerName],
        filters.query,
      ),
    );

    // Sort: Active first, then alphabetical by lastName, firstName
    data.sort((a, b) => {
      if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
      const lastCmp = a.lastName.localeCompare(b.lastName, "es");
      if (lastCmp !== 0) return lastCmp;
      return a.firstName.localeCompare(b.firstName, "es");
    });

    return { success: true, data };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar supervisores");
  }
}

// Fetch all (raw) for use in comboboxes.
export async function getSupervisorsForCombobox(): Promise<
  ActionResult<{ label: string; value: string }[]>
> {
  try {
    const supervisors = await fetchSupervisors();
    const options = supervisors
      .filter((s) => isUserEnabled(s.user_app_enabled))
      .map((s) => ({
        label: `${s.last_name}, ${s.first_name}`,
        value: s.id,
      }));
    return { success: true, data: options };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar supervisores");
  }
}

export async function getManagersForCombobox(): Promise<
  ActionResult<{ label: string; value: string }[]>
> {
  try {
    const managers = await fetchManagers();
    const options = managers.map((m) => ({
      label: `${m.last_name}, ${m.first_name}`,
      value: m.id,
    }));
    return { success: true, data: options };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar gerentes");
  }
}

export async function assignManagerToSupervisorAction(
  managerId: number,
  supervisorId: number,
  startDate: string,
  endDate?: string,
): Promise<ActionResult> {
  try {
    await assignSupervisorToManager(managerId, {
      id: supervisorId,
      start_date: startDate,
      end_date: endDate,
    });
    revalidatePath("/supervisors");
    return { success: true, data: undefined };
  } catch (error) {
    return buildErrorResult(error, "Error al asignar gerente");
  }
}
