import { Suspense } from "react";
import { ApiErrorBanner } from "@/components/shared/api-error-banner";
import { CreateButton } from "@/components/shared/create-button";
import { FilterPanel } from "@/components/shared/filter-panel";
import { getConfig } from "@/lib/config";
import { STATUS_FILTER_VALUES } from "@/lib/status-filter.constants";
import { getPointsOfSaleAction } from "./actions";
import { POS_FILTERS } from "./components/pos-filters";
import { PointsOfSaleTable } from "./components/pos-table";

export default async function PointsOfSalePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  const active =
    params.status === STATUS_FILTER_VALUES.ACTIVE
      ? true
      : params.status === STATUS_FILTER_VALUES.INACTIVE
        ? false
        : undefined;
  const query = typeof params.query === "string" ? params.query : undefined;
  const page = typeof params.page === "string" ? Number(params.page) : 0;
  const size = typeof params.size === "string" ? Number(params.size) : 10;

  const [result, { flags }] = await Promise.all([
    getPointsOfSaleAction({ active, query, page, size }),
    getConfig(),
  ]);
  const data = result.success ? result.data : [];
  const totalPages = result.success ? result.totalPages : 0;
  const currentPage = result.success ? result.currentPage : 0;
  // AppConfig FrontFeatureFlags -> allowMultiplePosDocuments. Off by
  // default: a point of sale holds at most one document unless explicitly
  // enabled, without needing a redeploy to toggle either way.
  const allowMultipleDocuments = flags.allowMultiplePosDocuments === true;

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
          headerActions={
            <CreateButton
              href="/points-of-sale/new"
              label="Nuevo Punto de Venta"
            />
          }
        >
          <h1 className="text-2xl font-bold">Puntos de Venta</h1>
        </FilterPanel>
      </Suspense>
      {!result.success && (
        <ApiErrorBanner message={result.error} errorType={result.errorType} />
      )}
      <PointsOfSaleTable
        data={data}
        pageCount={totalPages}
        currentPage={currentPage}
        pageSize={size}
        allowMultipleDocuments={allowMultipleDocuments}
      />
    </section>
  );
}
