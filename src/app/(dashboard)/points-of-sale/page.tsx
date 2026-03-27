
import { Suspense } from "react";
import { PointsOfSaleTable } from "./components/pos-table";
import { POS_FILTERS } from "./components/pos-filters";
import { FilterPanel } from "@/components/shared/filter-panel";
import { CreateButton } from "@/components/shared/create-button";
import { mockPointsOfSale } from "@/lib/mock-data";
import type { PointOfSale } from "@/lib/types";

// TODO: Replace mock data with real BFF call → getPointsOfSaleAction(searchParams)

export default async function PointsOfSalePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  // ── Mock filtering ──
  let data: PointOfSale[] = mockPointsOfSale;

  const statusFilter = typeof params.status === "string" ? params.status : undefined;
  if (statusFilter) {
    data = data.filter((p) => p.status === statusFilter);
  }
  const cuitFilter = typeof params.cuit === "string" ? params.cuit : undefined;
  if (cuitFilter) {
    data = data.filter((p) => p.cuit.includes(cuitFilter));
  }
  const businessNameFilter = typeof params.businessName === "string" ? params.businessName : undefined;
  if (businessNameFilter) {
    data = data.filter((p) =>
      p.businessName.toLowerCase().includes(businessNameFilter.toLowerCase()),
    );
  }
  const prescriptorFilter = typeof params.prescriptorCode === "string" ? params.prescriptorCode : undefined;
  if (prescriptorFilter) {
    data = data.filter((p) =>
      p.prescriptorCode.toLowerCase().includes(prescriptorFilter.toLowerCase()),
    );
  }
  const provinceFilter = typeof params.province === "string" ? params.province : undefined;
  if (provinceFilter) {
    data = data.filter((p) =>
      p.province.toLowerCase().includes(provinceFilter.toLowerCase()),
    );
  }

  return (
    <section className="space-y-4">
      <Suspense
        fallback={
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Puntos de Venta</h1>
          </div>
        }
      >
        <FilterPanel
          filters={POS_FILTERS}
          headerActions={<CreateButton href="/points-of-sale/new" label="Nuevo Punto de Venta" />}
        >
          <h1 className="text-2xl font-bold">Puntos de Venta</h1>
        </FilterPanel>
      </Suspense>
      <PointsOfSaleTable data={data} />
    </section>
  );
}



