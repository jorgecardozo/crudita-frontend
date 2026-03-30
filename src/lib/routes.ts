/**
 * Centralized route dictionary.
 * All application routes should be referenced from here.
 */
export const ROUTES = {
	HOME: "/",
	SUPERVISORS: "/supervisors",
	SUPERVISORS_NEW: "/supervisors/new",
	OFFICERS: "/officers",
	OFFICERS_NEW: "/officers/new",
	POINTS_OF_SALE: "/points-of-sale",
	POINTS_OF_SALE_NEW: "/points-of-sale/new",
} as const;
