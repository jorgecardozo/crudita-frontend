/**
 * Centralized route dictionary.
 * All application routes should be referenced from here.
 */
export const ROUTES = {
  HOME: "/",
  SUPERVISORS: "/supervisors",
  SUPERVISORS_NEW: "/supervisors/new",
  SUPERVISOR_DETAIL: (id: string) => `/supervisors/${id}` as const,
  SUPERVISOR_EDIT: (id: string) => `/supervisors/${id}/edit` as const,
  OFFICERS: "/officers",
  OFFICERS_NEW: "/officers/new",
  OFFICER_DETAIL: (id: string) => `/officers/${id}` as const,
  OFFICER_EDIT: (id: string) => `/officers/${id}/edit` as const,
  /** Global officer↔supervisor assignment history, across every officer — not scoped to one record. */
  SUPERVISOR_ASSIGNMENT_HISTORY: "/officers/supervisor-history",
  POINTS_OF_SALE: "/points-of-sale",
  POINTS_OF_SALE_NEW: "/points-of-sale/new",
  POINT_OF_SALE_DETAIL: (id: number) => `/points-of-sale/${id}` as const,
  POINT_OF_SALE_EDIT: (id: number) => `/points-of-sale/${id}/edit` as const,
  POINT_OF_SALE_ASSIGN_OFFICER: (id: number) =>
    `/points-of-sale/${id}/assign-officer` as const,
  /** Global officer↔point-of-sale assignment history, across every POS — not scoped to one record. */
  POS_ASSIGNMENT_HISTORY: "/points-of-sale/officer-history",
} as const;
