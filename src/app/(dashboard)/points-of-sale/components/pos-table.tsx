
"use client";

import { DataTable } from "@/components/ui/data-table/data-table";
import { pointOfSaleColumns } from "./columns";
import type { PointOfSale } from "@/lib/types";

export function PointsOfSaleTable({ data }: { data: PointOfSale[] }) {
  return (
    <DataTable
      columns={pointOfSaleColumns}
      data={data}
      rowClassName={(row) =>
        row.status === "INACTIVE" ? "opacity-50" : undefined
      }
      emptyMessage="No se encontraron puntos de venta."
    />
  );
}




