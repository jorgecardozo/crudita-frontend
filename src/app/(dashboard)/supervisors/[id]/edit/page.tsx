
import { notFound } from "next/navigation";
import { SupervisorForm } from "../../components/supervisor-form";
import { mockSupervisors, mockManagers } from "@/lib/mock-data";

// TODO: Replace mock data with real BFF calls → getSupervisorById(id), getManagers()

export default async function EditSupervisorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supervisor = mockSupervisors.find((s) => s.id === Number(id));

  if (!supervisor) {
    notFound();
  }

  const managerOptions = mockManagers.map((m) => ({
    label: `${m.lastName}, ${m.firstName}`,
    value: String(m.id),
  }));

  return (
    <SupervisorForm
      defaultValues={{
        fileNumber: supervisor.fileNumber,
        lastName: supervisor.lastName,
        firstName: supervisor.firstName,
        managerId: String(supervisor.manager.id),
        status: supervisor.status,
      }}
      managerOptions={managerOptions}
      mode="edit"
    />
  );
}




