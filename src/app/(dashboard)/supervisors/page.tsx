
import { Suspense } from "react";
import { SupervisorsTable } from "./components/supervisors-table";
import { SUPERVISOR_FILTERS } from "./components/supervisor-filters";
import { FilterPanel } from "@/components/shared/filter-panel";
import { CreateButton } from "@/components/shared/create-button";
import { mockSupervisors } from "@/lib/mock-data";
import type { Supervisor } from "@/lib/types";

// TODO: Replace mock data with real BFF call → getSupervisorsAction(searchParams)

export default async function SupervisorsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  // ── Mock filtering (simulates server-side filtering) ──
  let data: Supervisor[] = mockSupervisors;

  const statusFilter = typeof params.status === "string" ? params.status : undefined;
  if (statusFilter) {
    data = data.filter((s) => s.status === statusFilter);
  }
  const lastNameFilter = typeof params.lastName === "string" ? params.lastName : undefined;
  if (lastNameFilter) {
    data = data.filter((s) =>
      s.lastName.toLowerCase().includes(lastNameFilter.toLowerCase()),
    );
  }
  const fileNumberFilter = typeof params.fileNumber === "string" ? params.fileNumber : undefined;
  if (fileNumberFilter) {
    data = data.filter((s) => s.fileNumber.includes(fileNumberFilter));
  }

  return (
    <section className="space-y-4">
      <Suspense
        fallback={
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Supervisores</h1>
          </div>
        }
      >
        <FilterPanel
          filters={SUPERVISOR_FILTERS}
          headerActions={<CreateButton href="/supervisors/new" label="Nuevo Supervisor" />}
        >
          <h1 className="text-2xl font-bold">Supervisores</h1>
        </FilterPanel>
      </Suspense>
      <SupervisorsTable data={data} />
    </section>
  );
}



