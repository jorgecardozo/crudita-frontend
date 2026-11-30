import {
  mockAlliances,
  mockGroups,
  mockLocalities,
  mockManagerSupervisorRelations,
  mockManagers,
  mockOfficerPosAssignments,
  mockOfficers,
  mockPointsOfSale,
  mockPosOfficerAssignments,
  mockProvinces,
  mockSupervisorOfficerRelations,
  mockSupervisors,
} from "@/lib/mock-data";
import type {
  AssignmentRequest,
  DocumentDto,
  PageDto,
  PointOfSaleAssignmentDto,
  PointOfSaleDto,
  PointOfSaleRequest,
  SpringPage,
  UserAssignmentDto,
  UserGrpcDto,
  UserRelationDto,
} from "@/lib/types";

/**
 * In-memory mock backend — used by api-client.ts when MOCK_MODE=true.
 *
 * Mutable module-level state so create/update/assign actions actually
 * "stick" for the lifetime of the dev server (resets on restart). Seeded
 * from lib/mock-data.ts, which stays the read-only source of truth for
 * the initial shape of every entity.
 */

let posStore: PointOfSaleDto[] = mockPointsOfSale.map((p) => ({ ...p }));
let nextPosId = Math.max(...posStore.map((p) => p.id)) + 1;
let nextDocId =
  Math.max(1, ...posStore.flatMap((p) => p.documents.map((d) => d.id))) + 1;

let managerSupervisorRelations: UserRelationDto[] =
  mockManagerSupervisorRelations.map((r) => ({ ...r }));
let supervisorOfficerRelations: UserRelationDto[] =
  mockSupervisorOfficerRelations.map((r) => ({ ...r }));
let nextRelationId =
  Math.max(
    ...managerSupervisorRelations.map((r) => r.id),
    ...supervisorOfficerRelations.map((r) => r.id),
  ) + 1;

const officerPosAssignments: Record<string, PointOfSaleAssignmentDto[]> =
  Object.fromEntries(
    Object.entries(mockOfficerPosAssignments).map(([k, v]) => [
      k,
      v.map((a) => ({ ...a })),
    ]),
  );
const posOfficerAssignments: Record<number, UserAssignmentDto[]> =
  Object.fromEntries(
    Object.entries(mockPosOfficerAssignments).map(([k, v]) => [
      Number(k),
      v.map((a) => ({ ...a })),
    ]),
  );

function findUser(id: string): UserGrpcDto | null {
  return (
    mockManagers.find((u) => u.id === id) ??
    mockSupervisors.find((u) => u.id === id) ??
    mockOfficers.find((u) => u.id === id) ??
    null
  );
}

function paginate<T>(items: T[], page: number, size: number): PageDto<T> {
  const start = page * size;
  return {
    content: items.slice(start, start + size),
    page: {
      size,
      number: page,
      total_elements: items.length,
      total_pages: Math.max(1, Math.ceil(items.length / size)),
    },
  };
}

/** Parses `?key=value&...` into a plain lookup, tolerant of a missing `?`. */
function parseQuery(query: string): URLSearchParams {
  return new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
}

/** Splits "/foo/123/bar" into its segments, dropping the leading "". */
function segments(path: string): string[] {
  return path.split("?")[0].split("/").filter(Boolean);
}

type MockResult = { handled: true; data: unknown } | { handled: false };

const notHandled: MockResult = { handled: false };

function usersListResponse(
  pool: UserGrpcDto[],
  query: URLSearchParams,
): PageDto<UserGrpcDto> {
  const userAppEnabled = query.get("userAppEnabled");
  const filtered =
    userAppEnabled === null
      ? pool
      : pool.filter(
          (u) =>
            (u.user_app_enabled === true || u.user_app_enabled === 1) ===
            (userAppEnabled === "true"),
        );
  const page = Number(query.get("page") ?? 0);
  const size = Number(query.get("size") ?? (filtered.length || 1));
  return paginate(filtered, page, size);
}

/** Routes a GET request to the matching mock entity collection. */
function handleGet(path: string, query: URLSearchParams): MockResult {
  const parts = segments(path);

  if (parts[0] === "officers" && parts.length === 1) {
    return { handled: true, data: usersListResponse(mockOfficers, query) };
  }
  if (parts[0] === "supervisors" && parts.length === 1) {
    return { handled: true, data: usersListResponse(mockSupervisors, query) };
  }
  if (parts[0] === "managers" && parts.length === 1) {
    return { handled: true, data: usersListResponse(mockManagers, query) };
  }

  if (parts[0] === "location" && parts[1] === "provinces") {
    return { handled: true, data: mockProvinces };
  }
  if (parts[0] === "location" && parts[2] === "localities") {
    return { handled: true, data: mockLocalities };
  }

  if (parts[0] === "groups") {
    return { handled: true, data: mockGroups };
  }
  if (parts[0] === "alliances") {
    return { handled: true, data: mockAlliances };
  }

  if (parts[0] === "points-of-sale" && parts.length === 1) {
    let items = posStore;
    const active = query.get("active");
    if (active !== null) items = items.filter((p) => p.active === (active === "true"));
    const q = query.get("query");
    if (q) {
      const needle = q.toLowerCase();
      items = items.filter(
        (p) =>
          p.business_name.toLowerCase().includes(needle) ||
          p.cuit.includes(needle) ||
          String(p.code).includes(needle),
      );
    }
    const page = Number(query.get("page") ?? 0);
    const size = Number(query.get("size") ?? (items.length || 1));
    const start = page * size;
    const content = items.slice(start, start + size);
    const response: SpringPage<PointOfSaleDto> = {
      content,
      total_elements: items.length,
      total_pages: Math.max(1, Math.ceil(items.length / size)),
      number: page,
      size,
      first: page === 0,
      last: start + size >= items.length,
      empty: content.length === 0,
    };
    return { handled: true, data: response };
  }

  if (parts[0] === "points-of-sale" && parts.length === 2) {
    const pos = posStore.find((p) => p.id === Number(parts[1]));
    if (!pos) throw new MockNotFoundError();
    return { handled: true, data: pos };
  }

  if (
    parts[0] === "points-of-sale" &&
    parts[2] === "documents" &&
    parts.length === 3
  ) {
    const pos = posStore.find((p) => p.id === Number(parts[1]));
    return { handled: true, data: pos?.documents ?? [] };
  }

  if (
    parts[0] === "assignments" &&
    parts[1] === "officers" &&
    parts[3] === "supervisors"
  ) {
    const officerId = parts[2];
    return {
      handled: true,
      data: supervisorOfficerRelations.filter((r) => r.user?.id === officerId),
    };
  }
  if (
    parts[0] === "assignments" &&
    parts[1] === "supervisors" &&
    parts[3] === "managers"
  ) {
    const supervisorId = parts[2];
    return {
      handled: true,
      data: managerSupervisorRelations.filter(
        (r) => r.user?.id === supervisorId,
      ),
    };
  }
  if (
    parts[0] === "assignments" &&
    parts[1] === "officers" &&
    parts[3] === "points-of-sale"
  ) {
    return { handled: true, data: officerPosAssignments[parts[2]] ?? [] };
  }
  if (
    parts[0] === "assignments" &&
    parts[1] === "points-of-sale" &&
    parts[3] === "officers"
  ) {
    return {
      handled: true,
      data: posOfficerAssignments[Number(parts[2])] ?? [],
    };
  }

  return notHandled;
}

/** Thrown to mirror a real 404 (ApiError), caught by api-client.ts's mock branch. */
export class MockNotFoundError extends Error {}

function handlePost(path: string, body: unknown): MockResult {
  const parts = segments(path);

  if (parts[0] === "points-of-sale" && parts.length === 1) {
    const req = body as PointOfSaleRequest;
    const created: PointOfSaleDto = {
      id: nextPosId++,
      code: req.code,
      type: req.type,
      cuit: req.cuit,
      active: req.active,
      documents: [],
      group: mockGroups.find((g) => g.id === req.group_id) ?? null,
      alliance: mockAlliances.find((a) => a.id === req.alliance_id) ?? null,
      business_name: req.business_name,
      business_unit: req.business_unit,
      vehicle_kind: req.vehicle_kind,
      is_mkp: req.is_mkp ?? false,
      is_vivere: req.is_vivere ?? false,
      is_kaizen: req.is_kaizen ?? false,
      created_at: new Date().toISOString(),
      created_by: "mock-user",
      updated_at: new Date().toISOString(),
      updated_by: "mock-user",
      contact_information: {
        id: nextPosId,
        province:
          mockProvinces.find(
            (p) => p.id === req.contact_information.province_id,
          ) ?? mockProvinces[0],
        locality:
          mockLocalities.find(
            (l) => l.id === req.contact_information.locality_id,
          ) ?? mockLocalities[0],
        address: req.contact_information.address,
        phone: req.contact_information.phone,
        contact_name: req.contact_information.contact_name,
        contact_email: req.contact_information.contact_email,
        zip_code: req.contact_information.zip_code,
        area_code: req.contact_information.area_code,
      },
      officer: null,
    };
    posStore = [...posStore, created];
    return { handled: true, data: created };
  }

  if (
    parts[0] === "assignments" &&
    parts[1] === "officers" &&
    parts[3] === "point-of-sale"
  ) {
    const officerId = parts[2];
    const req = body as AssignmentRequest;
    const pos = posStore.find((p) => p.id === req.id);
    if (pos) {
      const officer = findUser(officerId);
      posStore = posStore.map((p) =>
        p.id === pos.id ? { ...p, officer } : p,
      );
      const existing = posOfficerAssignments[pos.id] ?? [];
      posOfficerAssignments[pos.id] = [
        ...existing.map((a) =>
          a.end_date ? a : { ...a, end_date: req.start_date },
        ),
        { officer, start_date: req.start_date, end_date: null },
      ];
      const entry: PointOfSaleAssignmentDto = {
        point_of_sale: pos,
        start_date: req.start_date,
        end_date: null,
      };
      const existingByOfficer = officerPosAssignments[officerId] ?? [];
      officerPosAssignments[officerId] = [
        ...existingByOfficer.map((a) =>
          a.end_date ? a : { ...a, end_date: req.start_date },
        ),
        entry,
      ];
      return { handled: true, data: entry };
    }
  }

  if (
    parts[0] === "assignments" &&
    parts[1] === "supervisors" &&
    parts[3] === "officers"
  ) {
    const supervisorId = parts[2];
    const req = body as AssignmentRequest;
    const officer = findUser(String(req.id));
    const supervisor = findUser(supervisorId);
    supervisorOfficerRelations = [
      ...supervisorOfficerRelations.map((r) =>
        r.user?.id === officer?.id && !r.end_date
          ? { ...r, end_date: req.start_date }
          : r,
      ),
      {
        id: nextRelationId++,
        user: officer,
        related_user: supervisor,
        start_date: req.start_date,
        end_date: null,
      },
    ];
    const created = supervisorOfficerRelations[supervisorOfficerRelations.length - 1];
    return { handled: true, data: created };
  }

  if (
    parts[0] === "assignments" &&
    parts[1] === "managers" &&
    parts[3] === "supervisors"
  ) {
    const managerId = parts[2];
    const req = body as AssignmentRequest;
    const supervisor = findUser(String(req.id));
    const manager = findUser(managerId);
    managerSupervisorRelations = [
      ...managerSupervisorRelations.map((r) =>
        r.user?.id === supervisor?.id && !r.end_date
          ? { ...r, end_date: req.start_date }
          : r,
      ),
      {
        id: nextRelationId++,
        user: supervisor,
        related_user: manager,
        start_date: req.start_date,
        end_date: null,
      },
    ];
    const created =
      managerSupervisorRelations[managerSupervisorRelations.length - 1];
    return { handled: true, data: created };
  }

  if (
    parts[0] === "points-of-sale" &&
    parts[2] === "documents" &&
    parts.length === 3
  ) {
    const posId = Number(parts[1]);
    const doc: DocumentDto = {
      id: nextDocId++,
      point_of_sale_id: posId,
      file_path: `pos/${posId}/mock-upload-${nextDocId}.pdf`,
      created_at: new Date().toISOString(),
      created_by: "mock-user",
      original_filename: (body as { filename?: string })?.filename,
      content_type: "application/octet-stream",
      replaced: false,
    };
    posStore = posStore.map((p) =>
      p.id === posId ? { ...p, documents: [...p.documents, doc] } : p,
    );
    return { handled: true, data: doc };
  }

  return notHandled;
}

function handlePut(path: string, body: unknown): MockResult {
  const parts = segments(path);
  if (parts[0] === "points-of-sale" && parts.length === 2) {
    const id = Number(parts[1]);
    const current = posStore.find((p) => p.id === id);
    if (!current) throw new MockNotFoundError();
    const req = body as PointOfSaleRequest;
    const updated: PointOfSaleDto = {
      ...current,
      code: req.code,
      type: req.type,
      cuit: req.cuit,
      active: req.active,
      group: mockGroups.find((g) => g.id === req.group_id) ?? current.group,
      alliance:
        mockAlliances.find((a) => a.id === req.alliance_id) ?? current.alliance,
      business_name: req.business_name,
      business_unit: req.business_unit,
      vehicle_kind: req.vehicle_kind,
      is_mkp: req.is_mkp ?? current.is_mkp,
      is_vivere: req.is_vivere ?? current.is_vivere,
      is_kaizen: req.is_kaizen ?? current.is_kaizen,
      updated_at: new Date().toISOString(),
      updated_by: "mock-user",
      contact_information: {
        ...current.contact_information,
        province:
          mockProvinces.find(
            (p) => p.id === req.contact_information.province_id,
          ) ?? current.contact_information.province,
        locality:
          mockLocalities.find(
            (l) => l.id === req.contact_information.locality_id,
          ) ?? current.contact_information.locality,
        address: req.contact_information.address,
        phone: req.contact_information.phone,
        contact_name: req.contact_information.contact_name,
        contact_email: req.contact_information.contact_email,
        zip_code: req.contact_information.zip_code,
        area_code: req.contact_information.area_code,
      },
    };
    posStore = posStore.map((p) => (p.id === id ? updated : p));
    return { handled: true, data: updated };
  }
  return notHandled;
}

function handleDelete(path: string): MockResult {
  const parts = segments(path);
  if (
    parts[0] === "points-of-sale" &&
    parts[2] === "documents" &&
    parts.length === 4
  ) {
    const posId = Number(parts[1]);
    const docId = Number(parts[3]);
    posStore = posStore.map((p) =>
      p.id === posId
        ? { ...p, documents: p.documents.filter((d) => d.id !== docId) }
        : p,
    );
    return { handled: true, data: undefined };
  }
  return notHandled;
}

/**
 * Entry point called from api-client.ts when MOCK_MODE is on. `endpoint` is
 * the raw path api-client.ts was given (e.g. "/officers?appCode=...").
 * Throws MockNotFoundError for a GET-by-id miss (mirrors a real 404);
 * throws a generic Error for anything else unmapped, so a gap here fails
 * loudly instead of silently returning undefined to a caller expecting data.
 */
export function routeMockRequest(
  method: string,
  endpoint: string,
  body: unknown,
): unknown {
  const [path, rawQuery = ""] = endpoint.split("?");
  const query = parseQuery(rawQuery);

  const result =
    method === "GET"
      ? handleGet(path, query)
      : method === "POST"
        ? handlePost(path, body)
        : method === "PUT"
          ? handlePut(path, body)
          : method === "DELETE"
            ? handleDelete(path)
            : notHandled;

  if (!result.handled) {
    throw new Error(`MOCK_MODE: no mock handler for ${method} ${endpoint}`);
  }
  return result.data;
}
