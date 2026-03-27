
export interface Manager {
  id: number;
  fileNumber: string;
  lastName: string;
  firstName: string;
  startDate: string;
  endDate: string | null;
}

export interface Supervisor {
  id: number;
  fileNumber: string;
  lastName: string;
  firstName: string;
  status: "ACTIVE" | "INACTIVE";
  manager: Pick<Manager, "id" | "lastName" | "firstName">;
}

export interface Officer {
  id: number;
  fileNumber: string;
  lastName: string;
  firstName: string;
  status: "ACTIVE" | "INACTIVE";
  supervisor: Pick<Supervisor, "id" | "lastName" | "firstName">;
  effectiveDate: string;
}

/** Supervisor history entry for an Officer */
export interface OfficerSupervisorLog {
  id: number;
  officerId: number;
  supervisor: Pick<Supervisor, "id" | "lastName" | "firstName">;
  startDate: string;
  endDate: string | null;
}

/** Point of Sale */
export interface PointOfSale {
  id: number;
  channel: string;
  prescriptorCode: string;
  cuit: string;
  group: string;
  businessName: string;
  province: string;
  city: string;
  zipCode: string;
  vehicleType: string;
  brand: string;
  brandDetail: string;
  status: "ACTIVE" | "INACTIVE";
  officer: Pick<Officer, "id" | "lastName" | "firstName"> | null;
  supervisor: Pick<Supervisor, "id" | "lastName" | "firstName"> | null;
  expirationDate: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };




