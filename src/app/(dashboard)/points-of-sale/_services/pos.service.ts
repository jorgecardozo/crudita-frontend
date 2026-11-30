// Libraries
import { ApiError, apiClient, apiClientMultipart } from "@/lib/api-client";

// Types
import type {
  AllianceDto,
  AssignmentRequest,
  DocumentDto,
  GroupDto,
  PaginatedResponse,
  PointOfSaleAssignmentDto,
  PointOfSaleDto,
  PointOfSaleRequest,
  PosOfficerHistoryRow,
  SpringPage,
  UserAssignmentDto,
} from "@/lib/types";

// ── Query params builder ──

function buildPosQueryParams(params: {
  active?: boolean;
  query?: string;
  page?: number;
  size?: number;
  sort?: string[];
}): string {
  const sp = new URLSearchParams();

  if (params.active !== undefined) sp.set("active", String(params.active));
  if (params.query) sp.set("query", params.query);
  if (params.page !== undefined) sp.set("page", String(params.page));
  if (params.size !== undefined) sp.set("size", String(params.size));
  if (params.sort) {
    for (const s of params.sort) sp.append("sort", s);
  }

  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

// ── CRUD ──

export async function fetchPointsOfSale(params: {
  active?: boolean;
  query?: string;
  page?: number;
  size?: number;
  sort?: string[];
}): Promise<PaginatedResponse<PointOfSaleDto>> {
  const qs = buildPosQueryParams(params);
  const data = await apiClient<SpringPage<PointOfSaleDto>>(
    `/points-of-sale${qs}`,
    {
      tags: ["points-of-sale"],
      revalidate: 30,
    },
  );

  const content = data?.content ?? [];
  const meta = data?.page;
  return {
    content,
    totalElements:
      data?.total_elements ??
      meta?.total_elements ??
      meta?.totalElements ??
      content.length,
    totalPages: data?.total_pages ?? meta?.total_pages ?? meta?.totalPages ?? 1,
    number: data?.number ?? meta?.number ?? params.page ?? 0,
    size: data?.size ?? meta?.size ?? params.size ?? content.length,
    first: data?.first ?? true,
    last: data?.last ?? true,
    empty: data?.empty ?? content.length === 0,
  };
}

export async function fetchPointOfSaleById(
  id: number,
): Promise<PointOfSaleDto | null> {
  try {
    return await apiClient<PointOfSaleDto>(`/points-of-sale/${id}`, {
      tags: [`pos-${id}`],
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function createPointOfSale(
  body: PointOfSaleRequest,
): Promise<PointOfSaleDto> {
  return apiClient<PointOfSaleDto>("/points-of-sale", {
    method: "POST",
    body,
  });
}

export async function updatePointOfSale(
  id: number,
  body: PointOfSaleRequest,
): Promise<PointOfSaleDto> {
  return apiClient<PointOfSaleDto>(`/points-of-sale/${id}`, {
    method: "PUT",
    body,
  });
}

// ── Assignments ──

export async function assignOfficerToPos(
  officerId: number,
  request: AssignmentRequest,
): Promise<PointOfSaleAssignmentDto> {
  return apiClient<PointOfSaleAssignmentDto>(
    `/assignments/officers/${officerId}/point-of-sale`,
    { method: "POST", body: request },
  );
}

export async function fetchPosOfficers(
  pointOfSaleId: number,
): Promise<UserAssignmentDto[]> {
  return apiClient<UserAssignmentDto[]>(
    `/assignments/points-of-sale/${pointOfSaleId}/officers`,
    { tags: [`pos-${pointOfSaleId}-officers`] },
  );
}

export async function fetchPosOfficersOrEmpty(
  pointOfSaleId: number,
): Promise<UserAssignmentDto[]> {
  try {
    return await fetchPosOfficers(pointOfSaleId);
  } catch {
    return [];
  }
}

/**
 * Fetch every officer-assignment change across EVERY point of sale — the
 * "Historial de Puntos de Venta" global view. There's no backend endpoint
 * for this directly (only per-POS: /assignments/points-of-sale/:id/
 * officers), so this fans out the same way the officer-side history view
 * does: fetch every POS, then each one's assignment history in parallel.
 */
export async function fetchAllPosOfficerHistory(): Promise<
  PosOfficerHistoryRow[]
> {
  const { content: allPos } = await fetchPointsOfSale({ page: 0, size: 500 });
  const histories = await Promise.all(
    allPos.map(async (pointOfSale) => {
      const assignments = await fetchPosOfficersOrEmpty(pointOfSale.id);
      return assignments.map(
        (assignment): PosOfficerHistoryRow => ({ pointOfSale, assignment }),
      );
    }),
  );
  return histories
    .flat()
    .sort((a, b) =>
      b.assignment.start_date.localeCompare(a.assignment.start_date),
    );
}

// ── Groups & Alliances ──

export async function fetchGroups(): Promise<GroupDto[]> {
  return apiClient<GroupDto[]>("/groups", {
    tags: ["groups"],
    revalidate: 60,
  });
}

export async function fetchAlliances(): Promise<AllianceDto[]> {
  return apiClient<AllianceDto[]>("/alliances", {
    tags: ["alliances"],
    revalidate: 60,
  });
}

// ── Documents ──
// Documents are managed through dedicated endpoints nested under the point
// of sale — never embedded in the POS create/update payloads.

export async function fetchPosDocuments(
  pointOfSaleId: number,
): Promise<DocumentDto[]> {
  return apiClient<DocumentDto[]>(
    `/points-of-sale/${pointOfSaleId}/documents`,
    { tags: [`pos-${pointOfSaleId}-documents`] },
  );
}

export async function fetchPosDocumentsOrEmpty(
  pointOfSaleId: number,
): Promise<DocumentDto[]> {
  try {
    return await fetchPosDocuments(pointOfSaleId);
  } catch {
    return [];
  }
}

export async function uploadDocument(
  pointOfSaleId: number,
  file: File,
): Promise<DocumentDto> {
  const formData = new FormData();
  formData.append("file", file);
  return apiClientMultipart<DocumentDto>(
    `/points-of-sale/${pointOfSaleId}/documents`,
    formData,
  );
}

export async function deleteDocument(
  pointOfSaleId: number,
  documentId: number,
): Promise<void> {
  await apiClient<void>(
    `/points-of-sale/${pointOfSaleId}/documents/${documentId}`,
    { method: "DELETE" },
  );
}
