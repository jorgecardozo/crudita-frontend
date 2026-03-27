
"use client";

import { DataTable } from "@/components/ui/data-table/data-table";
import { officerColumns } from "./columns";
import type { Officer } from "@/lib/types";

export function OfficersTable({ data }: { data: Officer[] }) {
  return (
    <DataTable
      columns={officerColumns}
      data={data}
      rowClassName={(row) =>
        row.status === "INACTIVE" ? "opacity-50" : undefined
      }
      emptyMessage="No se encontraron oficiales."
    />
  );
}




