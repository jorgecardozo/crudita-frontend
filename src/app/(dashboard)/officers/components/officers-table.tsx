"use client";

import type { VisibilityState } from "@tanstack/react-table";
import type { Dispatch, SetStateAction } from "react";
import { useMemo } from "react";
import { DataTable } from "@/components/design-system/data-table/data-table";
import type { OfficerRow } from "@/lib/types";
import { getOfficerColumns } from "./columns";

export function OfficersTable({
  data,
  columnVisibility,
  onColumnVisibilityChange,
  onSupervisorClick,
}: {
  data: OfficerRow[];
  columnVisibility?: VisibilityState;
  onColumnVisibilityChange?: Dispatch<SetStateAction<VisibilityState>>;
  onSupervisorClick: (officer: OfficerRow) => void;
}) {
  const columns = useMemo(
    () => getOfficerColumns(onSupervisorClick),
    [onSupervisorClick],
  );

  return (
    <DataTable
      columns={columns}
      data={data}
      emptyMessage="No se encontraron oficiales."
      columnVisibility={columnVisibility}
      onColumnVisibilityChange={onColumnVisibilityChange}
    />
  );
}
