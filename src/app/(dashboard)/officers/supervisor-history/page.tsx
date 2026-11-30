// Libs
import { fetchAllOfficerSupervisorHistory } from "../_services/officer.service";

// Components
import { SupervisorHistoryGlobalTable } from "./components/supervisor-history-global-table";

export default async function SupervisorHistoryPage() {
  const history = await fetchAllOfficerSupervisorHistory();

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Historial de Supervisores</h1>
      <SupervisorHistoryGlobalTable data={history} />
    </section>
  );
}
