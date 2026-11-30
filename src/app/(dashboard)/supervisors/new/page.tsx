import { redirect } from "next/navigation";

/**
 * "New Supervisor" page — redirects back to the list.
 *
 * Supervisors are sourced from an external gRPC user service and cannot be created from this frontend.
 *
 * This route is preserved so it can be replaced with a real form if the backend adds supervisor
 * creation support in the future.
 */
export default function NewSupervisorPage() {
  redirect("/supervisors");
}
