"use client";

import { useMemo } from "react";
import { DataTable } from "@/components/ui/data-table/data-table";
import type { PointOfSaleDto } from "@/lib/types";
import { getPointOfSaleColumns } from "./columns";

interface PointsOfSaleTableProps {
  data: PointOfSaleDto[];
  pageCount: number;
  currentPage: number;
  pageSize: number;
  /** AppConfig FrontFeatureFlags -> allowMultiplePosDocuments. */
  allowMultipleDocuments: boolean;
}

export function PointsOfSaleTable({
  data,
  pageCount,
  currentPage,
  pageSize,
  allowMultipleDocuments,
}: PointsOfSaleTableProps) {
  const columns = useMemo(
    () => getPointOfSaleColumns(allowMultipleDocuments),
    [allowMultipleDocuments],
  );

  return (
    <DataTable
      columns={columns}
      data={data}
      emptyMessage="No se encontraron puntos de venta."
      pageCount={pageCount}
      currentPage={currentPage}
      pageSize={pageSize}
    />
  );
}
