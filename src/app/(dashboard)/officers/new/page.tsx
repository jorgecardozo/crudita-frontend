import { redirect } from "next/navigation";

/**
 * "New Officer" page — redirects back to the list.
 *
 * Officers are sourced from an external gRPC user service and cannot be created from this frontend.
 *
 * This route is preserved so it can be replaced with a real form if the backend adds officer
 * creation support in the future.
 */
export default function NewOfficerPage() {
  redirect("/officers");
}
