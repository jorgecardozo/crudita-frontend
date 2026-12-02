"use client";

import type { VisibilityState } from "@tanstack/react-table";
import type { Dispatch, SetStateAction } from "react";
import { DataTable } from "@/components/design-system/data-table/data-table";
import type { SupervisorRow } from "@/lib/types";
import { supervisorColumns } from "./columns";

export function SupervisorsTable({
  data,
  columnVisibility,
  onColumnVisibilityChange,
}: {
  data: SupervisorRow[];
  columnVisibility?: VisibilityState;
  onColumnVisibilityChange?: Dispatch<SetStateAction<VisibilityState>>;
}) {
  return (
    <DataTable
      columns={supervisorColumns}
      data={data}
      emptyMessage="No se encontraron supervisores."
      columnVisibility={columnVisibility}
      onColumnVisibilityChange={onColumnVisibilityChange}
    />
  );
}
