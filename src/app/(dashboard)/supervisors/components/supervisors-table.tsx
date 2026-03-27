
"use client";

import { DataTable } from "@/components/ui/data-table/data-table";
import { supervisorColumns } from "./columns";
import type { Supervisor } from "@/lib/types";

export function SupervisorsTable({ data }: { data: Supervisor[] }) {
  return (
    <DataTable
      columns={supervisorColumns}
      data={data}
      rowClassName={(row) =>
        row.status === "INACTIVE" ? "opacity-50" : undefined
      }
      emptyMessage="No se encontraron supervisores."
    />
  );
}




