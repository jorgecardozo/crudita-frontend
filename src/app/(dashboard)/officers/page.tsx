
import { Suspense } from "react";
import { OfficersTable } from "./components/officers-table";
import { OFFICER_FILTERS } from "./components/officer-filters";
import { FilterPanel } from "@/components/shared/filter-panel";
import { CreateButton } from "@/components/shared/create-button";
import { mockOfficers } from "@/lib/mock-data";
import type { Officer } from "@/lib/types";

// TODO: Replace mock data with real BFF call → getOfficersAction(searchParams)

export default async function OfficersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  // ── Mock filtering ──
  let data: Officer[] = mockOfficers;

  const statusFilter = typeof params.status === "string" ? params.status : undefined;
  if (statusFilter) {
    data = data.filter((o) => o.status === statusFilter);
  }
  const lastNameFilter = typeof params.lastName === "string" ? params.lastName : undefined;
  if (lastNameFilter) {
    data = data.filter((o) =>
      o.lastName.toLowerCase().includes(lastNameFilter.toLowerCase()),
    );
  }
  const fileNumberFilter = typeof params.fileNumber === "string" ? params.fileNumber : undefined;
  if (fileNumberFilter) {
    data = data.filter((o) => o.fileNumber.includes(fileNumberFilter));
  }
  const supervisorFilter = typeof params.supervisor === "string" ? params.supervisor : undefined;
  if (supervisorFilter) {
    data = data.filter((o) =>
      `${o.supervisor.lastName} ${o.supervisor.firstName}`
        .toLowerCase()
        .includes(supervisorFilter.toLowerCase()),
    );
  }

  return (
    <section className="space-y-4">
      <Suspense
        fallback={
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Oficiales</h1>
          </div>
        }
      >
        <FilterPanel
          filters={OFFICER_FILTERS}
          headerActions={<CreateButton href="/officers/new" label="Nuevo Oficial" />}
        >
          <h1 className="text-2xl font-bold">Oficiales</h1>
        </FilterPanel>
      </Suspense>
      <OfficersTable data={data} />
    </section>
  );
}



