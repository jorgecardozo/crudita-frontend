"use client";

import type { VisibilityState } from "@tanstack/react-table";
import type { Dispatch, SetStateAction } from "react";
import { useMemo } from "react";
import { DataTable } from "@/components/design-system/data-table/data-table";
import type { PointOfSaleDto } from "@/lib/types";
import { getPointOfSaleColumns } from "./columns";

interface PointsOfSaleTableProps {
  data: PointOfSaleDto[];
  pageCount: number;
  currentPage: number;
  pageSize: number;
  /** AppConfig FrontFeatureFlags -> allowMultiplePosDocuments. */
  allowMultipleDocuments: boolean;
  columnVisibility?: VisibilityState;
  onColumnVisibilityChange?: Dispatch<SetStateAction<VisibilityState>>;
  onRowClick?: (row: PointOfSaleDto) => void;
  onAssignOfficerClick: (pos: PointOfSaleDto) => void;
}

export function PointsOfSaleTable({
  data,
  pageCount,
  currentPage,
  pageSize,
  allowMultipleDocuments,
  columnVisibility,
  onColumnVisibilityChange,
  onRowClick,
  onAssignOfficerClick,
}: PointsOfSaleTableProps) {
  const columns = useMemo(
    () => getPointOfSaleColumns(allowMultipleDocuments, onAssignOfficerClick),
    [allowMultipleDocuments, onAssignOfficerClick],
  );

  return (
    <DataTable
      columns={columns}
      data={data}
      emptyMessage="No se encontraron puntos de venta."
      pageCount={pageCount}
      currentPage={currentPage}
      pageSize={pageSize}
      columnVisibility={columnVisibility}
      onColumnVisibilityChange={onColumnVisibilityChange}
      onRowClick={onRowClick}
    />
  );
}
