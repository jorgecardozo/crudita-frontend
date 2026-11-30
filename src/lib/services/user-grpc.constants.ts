/** Static constants for the gRPC-backed user listing module (/officers, /supervisors, /managers). */

/** Page size used when paginating through PageDto responses. */
export const USER_GRPC_PAGE_SIZE = 200;

/**
 * Roles the backend forwards to the gRPC user service (roles query param),
 * one per listing endpoint.
 */
export const USER_GRPC_ROLE_OFFICER = "OFICIAL";
export const USER_GRPC_ROLE_SUPERVISOR = "SUPERVISOR";
export const USER_GRPC_ROLE_MANAGER = "MANAGER";
