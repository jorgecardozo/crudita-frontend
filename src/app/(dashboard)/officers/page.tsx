
import { Suspense } from "react";
import { OfficersTable } from "./components/officers-table";
import { OFFICER_FILTERS } from "./components/officer-filters";
import { FilterPanel } from "@/components/shared/filter-panel";
import { CreateButton } from "@/components/shared/create-button";
import { getOfficersAction } from "./actions";
import type { Officer } from "@/lib/types";

export default async function OfficersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  const filters: Record<string, string | undefined> = {
    status: typeof params.status === "string" ? params.status : undefined,
    lastName: typeof params.lastName === "string" ? params.lastName : undefined,
    fileNumber: typeof params.fileNumber === "string" ? params.fileNumber : undefined,
    supervisor: typeof params.supervisor === "string" ? params.supervisor : undefined,
  };

  const result = await getOfficersAction(filters);
  let data: Officer[] = result.success ? (result.data ?? []) : [];

  // ── Client-side filtering (while using mock data) ──
  if (filters.status) {
    data = data.filter((o) => o.status === filters.status);
  }
  if (filters.lastName) {
    data = data.filter((o) =>
      o.lastName.toLowerCase().includes(filters.lastName!.toLowerCase()),
    );
  }
  if (filters.fileNumber) {
    data = data.filter((o) => o.fileNumber.includes(filters.fileNumber!));
  }
  if (filters.supervisor) {
    data = data.filter((o) =>
      `${o.supervisor.lastName} ${o.supervisor.firstName}`
        .toLowerCase()
        .includes(filters.supervisor!.toLowerCase()),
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



