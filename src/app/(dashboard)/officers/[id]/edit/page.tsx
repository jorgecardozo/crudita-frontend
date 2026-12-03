// Components
import { FormPageLayout } from "@/components/shared/form-page-layout";

// Libs
import { withCurrentOption } from "@/lib/combobox-options";
import { ROUTES } from "@/lib/routes";
import { getSupervisorsForCombobox } from "../../../supervisors/actions";
import { fetchOfficerSupervisors } from "../../_services/officer.service";
import { ReassignSupervisorForm } from "../../components/reassign-supervisor-form";

/**
 * Officer edit page — currently serves the "Reassign Supervisor" flow.
 * TODO: Expand to full officer editing when backend supports field updates.
 */
export default async function EditOfficerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [assignments, supervisorResult] = await Promise.all([
    fetchOfficerSupervisors(id).catch(() => []),
    getSupervisorsForCombobox(),
  ]);

  const current = assignments.find((a) => !a.end_date);
  const officer = current?.user;
  const supervisor = current?.related_user ?? current?.user;

  const officerName = officer
    ? `${officer.last_name}, ${officer.first_name}`
    : "—";

  const currentSupervisorName = supervisor
    ? `${supervisor.last_name}, ${supervisor.first_name}`
    : "Sin supervisor asignado";

  const currentSupervisorId = current?.related_user?.id ?? null;

  // Keep the current assignee selectable even when filtered out of the options
  // (e.g. no longer in CONFIRMADO status) so the combobox stays preselected.
  const supervisorOptions = withCurrentOption(
    supervisorResult.success ? supervisorResult.data : [],
    currentSupervisorId,
    currentSupervisorName,
  );

  return (
    <FormPageLayout
      title={currentSupervisorId ? "Cambiar Supervisor" : "Asignar Supervisor"}
      description={`Oficial: ${officerName} (Legajo ${id})`}
      backHref={ROUTES.OFFICERS}
    >
      <ReassignSupervisorForm
        officerId={id}
        officerName={officerName}
        officerLegajo={id} // TODO: fetch real legajo if an officer-by-id endpoint becomes available
        currentSupervisorName={currentSupervisorName}
        currentSupervisorStartDate={current?.start_date ?? null}
        currentSupervisorId={currentSupervisorId}
        supervisorOptions={supervisorOptions}
      />
    </FormPageLayout>
  );
}
