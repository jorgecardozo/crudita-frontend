"use server";

// Server Actions — BFF layer for Points of Sale

import { revalidatePath, updateTag } from "next/cache";
import { buildErrorResult } from "@/lib/action-utils";
import {
  type PointOfSaleFormValues,
  pointOfSaleFormSchema,
} from "@/lib/schemas";
import type {
  ActionResult,
  DocumentDto,
  PaginatedActionResult,
  PointOfSaleDto,
  PointOfSaleRequest,
} from "@/lib/types";
import {
  fetchLocalitiesByProvince,
  fetchProvinces,
} from "./_services/location.service";
import {
  assignOfficerToPos,
  createPointOfSale,
  deleteDocument,
  fetchAlliances,
  fetchGroups,
  fetchPointOfSaleById,
  fetchPointsOfSale,
  updatePointOfSale,
  uploadDocument,
} from "./_services/pos.service";

export async function getPointsOfSaleAction(params: {
  active?: boolean;
  query?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedActionResult<PointOfSaleDto>> {
  try {
    const page = params.page ?? 0;
    const size = params.size ?? 10;

    // When active is undefined ("Todos"), fetch both active & inactive in parallel and merge.
    if (params.active === undefined) {
      const [activePage, inactivePage] = await Promise.all([
        fetchPointsOfSale({ active: true, query: params.query, page, size }),
        fetchPointsOfSale({ active: false, query: params.query, page, size }),
      ]);
      const data = [...activePage.content, ...inactivePage.content];
      const totalElements =
        activePage.totalElements + inactivePage.totalElements;
      const totalPages = Math.max(
        activePage.totalPages,
        inactivePage.totalPages,
      );
      return {
        success: true,
        data,
        totalPages,
        totalElements,
        currentPage: page,
      };
    }

    const result = await fetchPointsOfSale({
      active: params.active,
      query: params.query,
      page,
      size,
    });

    return {
      success: true,
      data: result.content,
      totalPages: result.totalPages,
      totalElements: result.totalElements,
      currentPage: result.number,
    };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar puntos de venta");
  }
}

export async function getPointOfSaleByIdAction(
  id: number,
): Promise<ActionResult<PointOfSaleDto>> {
  try {
    const data = await fetchPointOfSaleById(id);
    if (!data) {
      return {
        success: false,
        error: "Punto de venta no encontrado",
        errorType: "not-found",
      };
    }
    return { success: true, data };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar punto de venta");
  }
}

export async function createPointOfSaleAction(
  values: PointOfSaleFormValues,
  files?: File[],
): Promise<ActionResult<PointOfSaleDto>> {
  const parsed = pointOfSaleFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const body = mapFormToRequest(parsed.data);
    const created = await createPointOfSale(body);

    // The document endpoint needs an existing POS id, so uploads can only
    // happen after the create succeeds.
    if (files && files.length > 0) {
      try {
        await Promise.all(
          files.map((file) => uploadDocument(created.id, file)),
        );
      } catch (docError) {
        return buildErrorResult(
          docError,
          `El punto de venta se creó (id ${created.id}) pero falló la carga de documentos`,
        );
      }
    }

    updateTag("points-of-sale");
    updateTag(`pos-${created.id}-documents`);
    revalidatePath("/points-of-sale");
    return { success: true, data: created };
  } catch (error) {
    return buildErrorResult(error, "Error al crear punto de venta");
  }
}

export async function updatePointOfSaleAction(
  id: number,
  values: PointOfSaleFormValues,
  documentChanges?: { deleteIds: number[]; newFiles: File[] },
): Promise<ActionResult<PointOfSaleDto>> {
  const parsed = pointOfSaleFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const body = mapFormToRequest(parsed.data);
    const updated = await updatePointOfSale(id, body);

    // Document changes go through the dedicated /documents endpoints only
    // after the POS update itself succeeded.
    const deleteIds = documentChanges?.deleteIds ?? [];
    const newFiles = documentChanges?.newFiles ?? [];
    if (deleteIds.length > 0 || newFiles.length > 0) {
      try {
        await Promise.all(deleteIds.map((docId) => deleteDocument(id, docId)));
        await Promise.all(newFiles.map((file) => uploadDocument(id, file)));
      } catch (docError) {
        return buildErrorResult(
          docError,
          "El punto de venta se actualizó pero falló la carga de documentos",
        );
      }
    }

    updateTag("points-of-sale");
    updateTag(`pos-${id}`);
    updateTag(`pos-${id}-documents`);
    revalidatePath("/points-of-sale");
    return { success: true, data: updated };
  } catch (error) {
    return buildErrorResult(error, "Error al actualizar punto de venta");
  }
}

export async function assignOfficerToPointOfSaleAction(
  officerId: number,
  pointOfSaleId: number,
  startDate: string,
): Promise<ActionResult> {
  try {
    await assignOfficerToPos(officerId, {
      id: pointOfSaleId,
      start_date: startDate,
    });
    updateTag(`pos-${pointOfSaleId}`);
    updateTag(`pos-${pointOfSaleId}-officers`);
    revalidatePath("/points-of-sale");
    return { success: true, data: undefined };
  } catch (error) {
    return buildErrorResult(error, "Error al asignar oficial");
  }
}

// ── Documents ──

export async function uploadDocumentAction(
  pointOfSaleId: number,
  file: File,
): Promise<ActionResult<DocumentDto>> {
  try {
    const data = await uploadDocument(pointOfSaleId, file);
    updateTag("points-of-sale");
    updateTag(`pos-${pointOfSaleId}`);
    updateTag(`pos-${pointOfSaleId}-documents`);
    revalidatePath("/points-of-sale");
    revalidatePath(`/points-of-sale/${pointOfSaleId}/edit`);
    return { success: true, data };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar el documento");
  }
}

export async function deleteDocumentAction(
  documentId: number,
  pointOfSaleId: number,
): Promise<ActionResult<void>> {
  try {
    await deleteDocument(pointOfSaleId, documentId);
    updateTag("points-of-sale");
    updateTag(`pos-${pointOfSaleId}`);
    updateTag(`pos-${pointOfSaleId}-documents`);
    revalidatePath("/points-of-sale");
    revalidatePath(`/points-of-sale/${pointOfSaleId}/edit`);
    return { success: true, data: undefined };
  } catch (error) {
    return buildErrorResult(error, "Error al eliminar el documento");
  }
}

export async function getGroupsForCombobox(): Promise<
  ActionResult<{ label: string; value: string }[]>
> {
  try {
    const groups = await fetchGroups();
    const options = groups.map((g) => ({
      label: g.description,
      value: String(g.id),
    }));
    return { success: true, data: options };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar grupos");
  }
}

export async function getProvincesForCombobox(): Promise<
  ActionResult<{ label: string; value: string }[]>
> {
  try {
    const provinces = await fetchProvinces();
    return {
      success: true,
      data: provinces.map((province) => ({
        label: province.name,
        value: String(province.id),
      })),
    };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar provincias");
  }
}

export async function getLocalitiesForCombobox(
  provinceId: number,
): Promise<ActionResult<{ label: string; value: string }[]>> {
  try {
    const localities = await fetchLocalitiesByProvince(provinceId);
    return {
      success: true,
      data: localities.map((locality) => ({
        label: locality.name,
        value: String(locality.id),
      })),
    };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar localidades");
  }
}

export async function getAlliancesForCombobox(): Promise<
  ActionResult<{ label: string; value: string }[]>
> {
  try {
    const alliances = await fetchAlliances();
    const options = alliances.map((a) => ({
      label: a.description,
      value: String(a.id),
    }));
    return { success: true, data: options };
  } catch (error) {
    return buildErrorResult(error, "Error al cargar alianzas");
  }
}

export async function togglePointOfSaleStatusAction(
  id: number,
  currentlyActive: boolean,
): Promise<ActionResult<PointOfSaleDto>> {
  try {
    const current = await fetchPointOfSaleById(id);
    if (!current) {
      return {
        success: false,
        error: "Punto de venta no encontrado",
        errorType: "not-found",
      };
    }
    const body: PointOfSaleRequest = {
      code: current.code,
      type: current.type as PointOfSaleRequest["type"],
      cuit: current.cuit,
      business_name: current.business_name,
      business_unit: current.business_unit,
      vehicle_kind: current.vehicle_kind as PointOfSaleRequest["vehicle_kind"],
      active: !currentlyActive,
      group_id: current.group?.id,
      alliance_id: current.alliance?.id,
      is_mkp: current.is_mkp ?? false,
      is_vivere: current.is_vivere ?? false,
      is_kaizen: current.is_kaizen ?? false,
      contact_information: {
        province_id: current.contact_information.province.id,
        locality_id: current.contact_information.locality.id,
        address: current.contact_information.address,
        phone: current.contact_information.phone,
        contact_name: current.contact_information.contact_name,
        contact_email: current.contact_information.contact_email,
        zip_code: current.contact_information.zip_code,
        area_code: current.contact_information.area_code,
      },
    };

    const updated = await updatePointOfSale(id, body);
    updateTag("points-of-sale");
    updateTag(`pos-${id}`);
    revalidatePath("/points-of-sale");
    return { success: true, data: updated };
  } catch (error) {
    return buildErrorResult(
      error,
      `Error al ${currentlyActive ? "inhabilitar" : "habilitar"} punto de venta`,
    );
  }
}

// ── Helpers ──

/** Map camelCase form values → snake_case API request. */
function mapFormToRequest(values: PointOfSaleFormValues): PointOfSaleRequest {
  return {
    code: Number(values.code),
    type: values.type,
    cuit: values.cuit,
    business_name: values.businessName,
    business_unit: values.businessUnit,
    group_id: values.groupId ? Number(values.groupId) : undefined,
    alliance_id: values.allianceId ? Number(values.allianceId) : undefined,
    vehicle_kind: values.vehicleKind,
    // TODO: replace with an actual form field once the "Activo" toggle is added to pos-form.tsx.
    active: true,
    is_mkp: values.isMkp ?? false,
    is_vivere: values.isVivere ?? false,
    is_kaizen: values.isKaizen ?? false,
    contact_information: {
      province_id: Number(values.contactInformation.provinceId),
      locality_id: Number(values.contactInformation.localityId),
      address: values.contactInformation.address,
      phone: values.contactInformation.phone,
      contact_name: values.contactInformation.contactName,
      contact_email: values.contactInformation.contactEmail,
      zip_code: values.contactInformation.zipCode,
      area_code: values.contactInformation.areaCode,
    },
  };
}
