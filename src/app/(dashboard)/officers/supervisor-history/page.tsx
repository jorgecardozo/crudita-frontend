// Libraries
import { Users } from "lucide-react";
// Components
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { PageHeader } from "@/components/shared/page-header";
// Libs
import { ROUTES } from "@/lib/routes";
import { fetchAllOfficerSupervisorHistory } from "../_services/officer.service";
import { SupervisorHistoryGlobalTable } from "./components/supervisor-history-global-table";

export default async function SupervisorHistoryPage() {
  const history = await fetchAllOfficerSupervisorHistory();

  return (
    <section className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Oficiales", href: ROUTES.OFFICERS },
          { label: "Historial de Supervisores" },
        ]}
      />
      <PageHeader
        eyebrow="Gestión de Personal"
        title="Historial de Supervisores"
        description="Relaciones de supervisión de todos los oficiales"
        icon={Users}
      />
      <SupervisorHistoryGlobalTable data={history} />
    </section>
  );
}
