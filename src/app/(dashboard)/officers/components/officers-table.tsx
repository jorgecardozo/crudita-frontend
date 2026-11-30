"use client";

import { DataTable } from "@/components/ui/data-table/data-table";
import type { OfficerRow } from "@/lib/types";
import { officerColumns } from "./columns";

export function OfficersTable({ data }: { data: OfficerRow[] }) {
  return (
    <DataTable
      columns={officerColumns}
      data={data}
      emptyMessage="No se encontraron oficiales."
    />
  );
}
