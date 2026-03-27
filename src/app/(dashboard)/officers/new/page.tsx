
import { OfficerForm } from "../components/officer-form";
import { mockSupervisors } from "@/lib/mock-data";

// TODO: Replace mock data with real BFF call → getActiveSupervisors()

export default async function NewOfficerPage() {
  // Fetch active supervisors for the combobox (server-side)
  const supervisorOptions = mockSupervisors
    .filter((s) => s.status === "ACTIVE")
    .map((s) => ({
      label: `${s.lastName}, ${s.firstName}`,
      value: String(s.id),
    }));

  return <OfficerForm supervisorOptions={supervisorOptions} mode="create" />;
}




