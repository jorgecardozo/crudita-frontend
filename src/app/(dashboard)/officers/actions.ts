"use server";

// Server Actions — BFF layer for Officers

import { revalidatePath } from "next/cache";
import { buildErrorResult } from "@/lib/action-utils";
import { matchesUnifiedQuery } from "@/lib/search-utils";
import { isUserEnabled } from "@/lib/services/user-grpc.service";
import { STATUS_FILTER_VALUES } from "@/lib/status-filter.constants";
import type { ActionResult, OfficerRow } from "@/lib/types";
import {
  assignSupervisorToOfficer,
  fetchOfficers,
  getOfficersWithSupervisor,
} from "./_services/officer.service";

export async function getOfficersAction(
  filters: Record<string, string | undefined>,
): Promise<ActionResult<OfficerRow[]>> {
  try {
    const status = filters.status?.toUpperCase();
    const userAppEnabled =
      status === STATUS_FILTER_VALUES.ACTIVE
        ? true
        : status === STATUS_FILTER_VALUES.INACTIVE
          ? false
          : undefined;

    let data = await getOfficersWithSupervisor(userAppEnabled);

    // Safety net: keep filtering by enabled client-side in case the deployed
    // backend does not yet honor the userAppEnabled param.
    if (userAppEnabled !== undefined) {
      data = data.filter((o) => o.enabled === userAppEnabled);
    }

    // Unified search: every word must match some field (accent/case-insensitive)
    data = data.filter((o) =>
      matchesUnifiedQuery(
        [o.lastName, o.firstName, o.legajo, o.supervisorName],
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
    return buildErrorResult(error, "Error al cargar oficiales");
  }
}

export async function getOfficersForCombobox(): Promise<
  ActionResult<{ label: string; value: string }[]>
> {
  try {
    const officers = await fetchOfficers();
    const options = officers
      .filter((o) => isUserEnabled(o.user_app_enabled))
      .map((o) => ({
        label: `${o.last_name}, ${o.first_name}`,
        value: o.id,
      }));
    return { success: true, data: options };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar oficiales");
  }
}

export async function reassignSupervisorAction(
  officerId: number,
  newSupervisorId: number,
  effectiveDate: string,
): Promise<ActionResult> {
  try {
    await assignSupervisorToOfficer(newSupervisorId, {
      id: officerId,
      start_date: effectiveDate,
    });
    revalidatePath("/officers");
    return { success: true, data: undefined };
  } catch (error) {
    return buildErrorResult(error, "Error al reasignar supervisor");
  }
}
