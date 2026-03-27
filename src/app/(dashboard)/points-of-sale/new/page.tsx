
import { PointOfSaleForm } from "../components/pos-form";
import { mockOfficers, mockSupervisors } from "@/lib/mock-data";

// TODO: Replace mock data with real BFF calls → getActiveOfficers(), getActiveSupervisors()

export default async function NewPointOfSalePage() {
  const officerOptions = mockOfficers
    .filter((o) => o.status === "ACTIVE")
    .map((o) => ({
      label: `${o.lastName}, ${o.firstName}`,
      value: String(o.id),
    }));

  const supervisorOptions = mockSupervisors
    .filter((s) => s.status === "ACTIVE")
    .map((s) => ({
      label: `${s.lastName}, ${s.firstName}`,
      value: String(s.id),
    }));

  return (
    <PointOfSaleForm
      officerOptions={officerOptions}
      supervisorOptions={supervisorOptions}
      mode="create"
    />
  );
}




