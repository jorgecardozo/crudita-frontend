
"use server";

// Server Actions — BFF layer for Points of Sale

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";
import type { PointOfSale } from "@/lib/types";
import { pointOfSaleFormSchema, type PointOfSaleFormValues } from "@/lib/schemas";

// TODO: Replace mock implementations with real service calls via apiClient

export async function getPointsOfSaleAction(
  _filters: Record<string, string | undefined>,
): Promise<ActionResult<PointOfSale[]>> {
  // TODO: call posService.fetchPointsOfSale(filters)
  return { success: true, data: [] };
}

export async function createPointOfSaleAction(
  values: PointOfSaleFormValues,
): Promise<ActionResult> {
  const result = pointOfSaleFormSchema.safeParse(values);
  if (!result.success) {
    return { success: false, error: result.error.issues[0].message };
  }
  // TODO: call posService.createPointOfSale(result.data)
  revalidatePath("/points-of-sale");
  return { success: true, data: undefined };
}

export async function updatePointOfSaleAction(
  id: number,
  values: Partial<PointOfSaleFormValues>,
): Promise<ActionResult> {
  // TODO: call posService.updatePointOfSale(id, values)
  revalidatePath("/points-of-sale");
  return { success: true, data: undefined };
}

export async function togglePointOfSaleStatusAction(
  id: number,
): Promise<ActionResult> {
  // TODO: call posService.patchPointOfSaleStatus(id)
  revalidatePath("/points-of-sale");
  return { success: true, data: undefined };
}

export async function assignOfficerToPointOfSaleAction(
  posId: number,
  _officerId: number,
): Promise<ActionResult> {
  // TODO: call posService.assignOfficer(posId, officerId)
  revalidatePath("/points-of-sale");
  return { success: true, data: undefined };
}



