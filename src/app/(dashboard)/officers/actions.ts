
"use server";

// Server Actions — BFF layer for Officers

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";
import type { Officer } from "@/lib/types";
import { officerFormSchema, type OfficerFormValues } from "@/lib/schemas";

// TODO: Replace mock implementations with real service calls via apiClient

export async function getOfficersAction(
  _filters: Record<string, string | undefined>,
): Promise<ActionResult<Officer[]>> {
  // TODO: Replace with real service call: officerService.fetchOfficers(filters)
  const { mockOfficers } = await import("@/lib/mock-data");
  return { success: true, data: mockOfficers };
}

export async function createOfficerAction(
  values: OfficerFormValues,
): Promise<ActionResult> {
  const result = officerFormSchema.safeParse(values);
  if (!result.success) {
    return { success: false, error: result.error.issues[0].message };
  }
  // TODO: call officerService.createOfficer(result.data)
  revalidatePath("/officers");
  return { success: true, data: undefined };
}

export async function updateOfficerAction(
  id: number,
  values: Partial<OfficerFormValues>,
): Promise<ActionResult> {
  // TODO: call officerService.updateOfficer(id, values)
  revalidatePath("/officers");
  return { success: true, data: undefined };
}

export async function toggleOfficerStatusAction(
  id: number,
): Promise<ActionResult> {
  // TODO: call officerService.patchOfficerStatus(id)
  revalidatePath("/officers");
  return { success: true, data: undefined };
}

export async function reassignSupervisorAction(
  officerId: number,
  _newSupervisorId: number,
): Promise<ActionResult> {
  // TODO: call officerService.reassignSupervisor(officerId, newSupervisorId)
  revalidatePath("/officers");
  return { success: true, data: undefined };
}



