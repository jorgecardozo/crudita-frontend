/** User entity from the gRPC user service. Used for Supervisors, Officers, and Managers. */
export interface UserGrpcDto {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  cuitl: string;
  birthdate: string;
  creation_date: string;
  status: string;
  last_modified_date: string;
  business_model: string;
  redmine_email: string;
  legajo: string;
  /** Direct superior of the user, when the backend embeds it (nested UserDTO). */
  superior?: UserGrpcDto | null;
  /**
   * Whether the user is active in the application. The gRPC service may
   * serialize this as a boolean (true/false) or a flag (1/0); absent
   * in older responses.
   */
  user_app_enabled?: boolean | number | null;
}

/**
 * Page metadata block inside a PageDto — Spring's VIA_DTO serialization of
 * Page<T>. Both snake_case and camelCase keys are accepted because the exact
 * casing depends on whether the nested DTO honors the global naming strategy.
 */
export interface PageMetadata {
  size: number;
  number: number;
  total_elements?: number;
  totalElements?: number;
  total_pages?: number;
  totalPages?: number;
}

/**
 * Paginated response for /officers, /supervisors, /managers and /grpc/users.
 * The backend returns a Spring Page<T> serialized with
 * spring.data.web.pageable.serialization-mode=VIA_DTO, i.e.
 * { content: [...], page: { size, number, total_elements, total_pages } } —
 * NOT a bare array and NOT the legacy { users, total_pages } shape.
 */
export interface PageDto<T> {
  content: T[];
  page: PageMetadata;
}

/** Province catalog entry returned by Crudita API. */
export interface ProvinceDto {
  id: number;
  name: string;
}

/** Locality catalog entry returned by Crudita API. */
export interface LocalityDto {
  id: number;
  name: string;
}

/** Contact information embedded in a Point of Sale. */
export interface ContactInformationDto {
  id: number;
  province: ProvinceDto;
  locality: LocalityDto;
  address: string;
  phone: string;
  contact_name: string;
  contact_email: string;
  zip_code: string;
  area_code: string;
}

/** Document attached to a Point of Sale. */
export interface DocumentDto {
  id: number;
  point_of_sale_id: number;
  file_path: string;
  created_at: string;
  created_by: string;
  original_filename?: string;
  content_type?: string;
  replaced?: boolean;
}

/** Group a Point of Sale can belong to. */
export interface GroupDto {
  id: number;
  code: string;
  description: string;
}

/** Alliance a Point of Sale can belong to. */
export interface AllianceDto {
  id: number;
  code: string;
  description: string;
}

/**
 * Raw Spring Boot Page<T> JSON shape (snake_case) returned by the backend.
 * With serialization-mode=VIA_DTO the page metadata may instead arrive
 * nested under page — page is therefore optional and both shapes must be
 * handled by consumers.
 */
export interface SpringPage<T> {
  content: T[];
  total_pages?: number;
  total_elements?: number;
  number?: number;
  size?: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
  page?: PageMetadata;
}

/** Point of Sale response DTO. */
export interface PointOfSaleDto {
  id: number;
  code: number;
  type: string;
  cuit: string;
  active: boolean;
  documents: DocumentDto[];
  group: GroupDto | null;
  alliance: AllianceDto | null;
  business_name: string;
  business_unit: string;
  vehicle_kind: string;
  is_mkp: boolean;
  is_vivere: boolean;
  is_kaizen: boolean;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
  contact_information: ContactInformationDto;
  officer?: UserGrpcDto | null;
}

/** Contact information for POS create/update requests. Every field is required by the backend. */
export interface ContactInformationRequest {
  province_id: number;
  locality_id: number;
  address: string;
  phone: string;
  contact_name: string;
  contact_email: string;
  zip_code: string;
  area_code: string;
}

/** Request body for creating/updating a Point of Sale. */
export interface PointOfSaleRequest {
  code: number;
  type: "TERMINAL" | "SUCURSAL" | "CONCESIONARIO" | "COMERCIALIZADORA";
  cuit: string;
  business_name: string;
  business_unit: string;
  vehicle_kind:
    | "AGRO"
    | "AUTOS"
    | "LIVIANOS"
    | "MOTOS"
    | "PESADOS"
    | "PESADOS_AGRO"
    | "SUCURSAL"
    | "OTROS";
  contact_information: ContactInformationRequest;
  /** Documented as optional in the swagger, but the backend returns 400 Bad Request without it. */
  active: boolean;
  /** Links to an existing Group. */
  group_id?: number;
  /** Links to an existing Alliance. */
  alliance_id?: number;
  is_mkp?: boolean;
  is_vivere?: boolean;
  is_kaizen?: boolean;
}

/** Filter parameter for POS listing. */
export interface PointOfSaleFilter {
  query?: string;
}

/** Pagination parameter for POS listing. */
export interface Pageable {
  page: number;
  size: number;
  sort?: string[];
}

/** Spring Boot Page<T> response wrapper. */
export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number; // current page (0-based)
  size: number; // page size
  first: boolean;
  last: boolean;
  empty: boolean;
}

/** Paginated variant of ActionResult — carries page metadata alongside data. */
export type PaginatedActionResult<T> =
  | {
      success: true;
      data: T[];
      totalPages: number;
      totalElements: number;
      currentPage: number;
    }
  | { success: false; error: string; errorType?: ActionErrorType };

// ──────────────────────────────────────
// Assignment DTOs
// ──────────────────────────────────────

/**
 * Generic user ↔️ user assignment (manager↔️supervisor, supervisor↔️officer).
 * Backend UserRelationDTO: user is the path entity when populated,
 * related_user is always the assigned counterpart.
 */
export interface UserRelationDto {
  id: number;
  user: UserGrpcDto | null;
  related_user: UserGrpcDto | null;
  start_date: string;
  end_date: string | null;
}

/** Officer assigned to a Point of Sale — backend UserAssignmentsDTO. */
export interface UserAssignmentDto {
  officer: UserGrpcDto | null;
  start_date: string;
  end_date: string | null;
}

/** Point of Sale assigned to an officer — backend PointOfSaleAssignmentsDTO. */
export interface PointOfSaleAssignmentDto {
  point_of_sale: PointOfSaleDto;
  start_date: string;
  end_date: string | null;
}

/** Request body for creating an assignment (manager↔️supervisor, supervisor↔️officer, officer↔️POS). */
export interface AssignmentRequest {
  id: number;
  start_date: string;
  end_date?: string;
}

// ──────────────────────────────────────
// View-model types — UI display
// ──────────────────────────────────────

/** Supervisor enriched with their current manager for table display. */
export interface SupervisorRow {
  id: string;
  cuitl: string;
  legajo: string;
  lastName: string;
  firstName: string;
  status: string;
  /** Normalized active flag (from UserGrpcDto.enabled). */
  enabled: boolean;
  managerName: string;
}

/** Officer enriched with their current supervisor for table display. */
export interface OfficerRow {
  id: string;
  cuitl: string;
  legajo: string;
  lastName: string;
  firstName: string;
  status: string;
  /** Normalized active flag (from UserGrpcDto.enabled). */
  enabled: boolean;
  supervisorName: string;
  /** Start date of the current supervisor assignment */
  effectiveDate: string | null;
  /** id of the current supervisor assignment's related_user, for preselecting the reassign-supervisor combobox */
  currentSupervisorId: string | null;
}

/** Point of Sale flattened for table display. */
export interface PointOfSaleRow {
  id: number;
  code: number;
  type: string;
  cuit: string;
  active: boolean;
  group_name: string;
  business_name: string;
  business_unit: string;
  vehicle_kind: string;
  province: string;
  locality: string;
}

/**
 * One row of the global "Historial de Puntos de Venta" view — a single
 * officer-assignment change, with the Point of Sale it happened on attached
 * (UserAssignmentDto on its own doesn't carry that reference, since the
 * per-record endpoint it comes from is already scoped to one POS id).
 */
export interface PosOfficerHistoryRow {
  pointOfSale: PointOfSaleDto;
  assignment: UserAssignmentDto;
}

// ──────────────────────────────────────
// Internal helpers
// ──────────────────────────────────────

export type ActionErrorType = "permission" | "auth" | "not-found" | "server";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; errorType?: ActionErrorType };
