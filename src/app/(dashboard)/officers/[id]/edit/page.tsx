
import { notFound } from "next/navigation";
import { OfficerForm } from "../../components/officer-form";
import { mockOfficers, mockSupervisors } from "@/lib/mock-data";

// TODO: Replace mock data with real BFF calls → getOfficerById(id), getActiveSupervisors()

export default async function EditOfficerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const officer = mockOfficers.find((o) => o.id === Number(id));

  if (!officer) {
    notFound();
  }

  const supervisorOptions = mockSupervisors
    .filter((s) => s.status === "ACTIVE")
    .map((s) => ({
      label: `${s.lastName}, ${s.firstName}`,
      value: String(s.id),
    }));

  return (
    <OfficerForm
      defaultValues={{
        fileNumber: officer.fileNumber,
        lastName: officer.lastName,
        firstName: officer.firstName,
        supervisorId: String(officer.supervisor.id),
        effectiveDate: officer.effectiveDate,
        status: officer.status,
      }}
      supervisorOptions={supervisorOptions}
      mode="edit"
    />
  );
}




