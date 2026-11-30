// Libs
import { fetchAllPosOfficerHistory } from "../_services/pos.service";

// Components
import { PosOfficerHistoryGlobalTable } from "./components/pos-officer-history-global-table";

export default async function PosOfficerHistoryPage() {
  const history = await fetchAllPosOfficerHistory();

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Historial de Puntos de Venta</h1>
      <PosOfficerHistoryGlobalTable data={history} />
    </section>
  );
}
