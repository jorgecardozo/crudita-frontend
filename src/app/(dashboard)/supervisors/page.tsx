import { Suspense } from "react";
import { ApiErrorBanner } from "@/components/shared/api-error-banner";
import { FilterPanel } from "@/components/shared/filter-panel";
import { STATUS_FILTER_VALUES } from "@/lib/status-filter.constants";
import { getSupervisorsAction } from "./actions";
import { SUPERVISOR_FILTERS } from "./components/supervisor-filters";
import { SupervisorsTable } from "./components/supervisors-table";

export default async function SupervisorsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  const filters: Record<string, string | undefined> = {
    status:
      typeof params.status === "string"
        ? params.status
        : STATUS_FILTER_VALUES.ALL,
    query: typeof params.query === "string" ? params.query : undefined,
  };

  const result = await getSupervisorsAction(filters);
  const data = result.success ? result.data : [];

  return (
    <section className="space-y-4">
      <Suspense
        fallback={
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Supervisores</h1>
          </div>
        }
      >
        <FilterPanel filters={SUPERVISOR_FILTERS}>
          <h1 className="text-2xl font-bold">Supervisores</h1>
        </FilterPanel>
      </Suspense>
      {!result.success && (
        <ApiErrorBanner message={result.error} errorType={result.errorType} />
      )}
      <SupervisorsTable data={data} />
    </section>
  );
}
