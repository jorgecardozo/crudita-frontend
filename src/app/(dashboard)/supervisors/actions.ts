
"use server";

// Server Actions — BFF layer for Supervisors
// Each function validates input (Zod), calls the internal service,
// and handles cache revalidation.

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";
import type { Supervisor } from "@/lib/types";
import { supervisorFormSchema, type SupervisorFormValues } from "@/lib/schemas";

// TODO: Replace mock implementations with real service calls via apiClient

export async function getSupervisorsAction(
  _filters: Record<string, string | undefined>,
): Promise<ActionResult<Supervisor[]>> {
  // TODO: call supervisorService.fetchSupervisors(filters)
  return { success: true, data: [] };
}

export async function createSupervisorAction(
  values: SupervisorFormValues,
): Promise<ActionResult> {
  const result = supervisorFormSchema.safeParse(values);
  if (!result.success) {
    return { success: false, error: result.error.issues[0].message };
  }// TODO: call supervisorService.createSupervisor(result.data)
  revalidatePath("/supervisors");
  return { success: true, data: undefined };
}

export async function updateSupervisorAction(
  id: number,
  values: Partial<SupervisorFormValues>,
): Promise<ActionResult> {
  // TODO: call supervisorService.updateSupervisor(id, values)
  revalidatePath("/supervisors");
  return { success: true, data: undefined };
}

export async function toggleSupervisorStatusAction(
  id: number,
): Promise<ActionResult> {
  // TODO: call supervisorService.patchSupervisorStatus(id)
  revalidatePath("/supervisors");
  return { success: true, data: undefined };
}



