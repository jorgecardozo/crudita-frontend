"use client";

import { DataTable } from "@/components/ui/data-table/data-table";
import type { SupervisorRow } from "@/lib/types";
import { supervisorColumns } from "./columns";

export function SupervisorsTable({ data }: { data: SupervisorRow[] }) {
  return (
    <DataTable
      columns={supervisorColumns}
      data={data}
      emptyMessage="No se encontraron supervisores."
    />
  );
}
