// Components

// Libs
import { withCurrentOption } from "@/lib/combobox-options";
import { fetchManagers } from "@/lib/services/manager.service";
import { fetchSupervisorManagers } from "../../_services/supervisor.service";
import { AssignManagerForm } from "../../components/assign-manager-form";

/**
 * Supervisor edit page — currently serves the "Assign Manager" flow.
 * TODO: Expand to full supervisor editing when backend supports field updates.
 */
export default async function EditSupervisorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [assignments, managers] = await Promise.all([
    fetchSupervisorManagers(id).catch(() => []),
    fetchManagers().catch(() => []),
  ]);

  const current = assignments.find((a) => !a.end_date);
  const supervisor = current?.user;
  const manager = current?.related_user ?? current?.user;

  const supervisorName = supervisor
    ? `${supervisor.last_name}, ${supervisor.first_name}`
    : "—";

  const currentManagerName = manager
    ? `${manager.last_name}, ${manager.first_name}`
    : "Sin gerente asignado";

  const currentManagerId = current?.related_user?.id ?? null;

  // Keep the current assignee selectable even when filtered out of the options
  // (e.g. no longer in CONFIRMADO status) so the combobox stays preselected.
  const managerOptions = withCurrentOption(
    managers.map((m) => ({
      label: `${m.last_name}, ${m.first_name}`,
      value: m.id,
    })),
    currentManagerId,
    currentManagerName,
  );

  return (
    <AssignManagerForm
      supervisorId={id}
      supervisorName={supervisorName}
      supervisorLegajo={id} // TODO: fetch real legajo if a supervisor-by-id endpoint becomes available
      currentManagerName={currentManagerName}
      currentManagerStartDate={current?.start_date ?? null}
      currentManagerId={currentManagerId}
      managerOptions={managerOptions}
    />
  );
}
