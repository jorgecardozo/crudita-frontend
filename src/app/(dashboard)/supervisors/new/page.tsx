
import { SupervisorForm } from "../components/supervisor-form";
import { mockManagers } from "@/lib/mock-data";

// TODO: Replace mock data with real BFF call → getManagers()

export default async function NewSupervisorPage() {
  const managerOptions = mockManagers.map((m) => ({
    label: `${m.lastName}, ${m.firstName}`,
    value: String(m.id),
  }));

  return <SupervisorForm managerOptions={managerOptions} mode="create" />;
}




