// Libraries
import { Users } from "lucide-react";
// Components
import { Breadcrumb } from "@/components/shared/breadcrumb";
import { PageHeader } from "@/components/shared/page-header";
// Libs
import { ROUTES } from "@/lib/routes";
import { fetchAllPosOfficerHistory } from "../_services/pos.service";
import { PosOfficerHistoryGlobalTable } from "./components/pos-officer-history-global-table";

export default async function PosOfficerHistoryPage() {
  const history = await fetchAllPosOfficerHistory();

  return (
    <section className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Puntos de Venta", href: ROUTES.POINTS_OF_SALE },
          { label: "Historial de Puntos de Venta" },
        ]}
      />
      <PageHeader
        eyebrow="Red Comercial"
        title="Historial de Puntos de Venta"
        description="Oficiales asignados a cada punto de venta"
        icon={Users}
      />
      <PosOfficerHistoryGlobalTable data={history} />
    </section>
  );
}
