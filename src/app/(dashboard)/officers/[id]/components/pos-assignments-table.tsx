"use client";

// Libraries
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

// Components
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table/data-table";

// Libs
import { ROUTES } from "@/lib/routes";
// Types
import type { PointOfSaleAssignmentDto } from "@/lib/types";
import { LABEL_NO, LABEL_VIGENTE, LABEL_YES } from "@/lib/ui-labels";

function displayDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es-AR").format(date);
}

const columns: ColumnDef<PointOfSaleAssignmentDto>[] = [
  {
    id: "point_of_sale",
    header: "Punto de venta",
    accessorFn: (assignment) => assignment.point_of_sale.business_name,
    cell: ({ row }) => (
      <Link
        className="text-blue-600 hover:underline"
        href={ROUTES.POINT_OF_SALE_DETAIL(row.original.point_of_sale.id)}
      >
        {row.original.point_of_sale.business_name}
      </Link>
    ),
  },
  {
    id: "prescriptor",
    header: "Prescriptor",
    accessorFn: (assignment) => assignment.point_of_sale.code,
    cell: ({ row }) => row.original.point_of_sale.code || "—",
  },
  {
    id: "start_date",
    header: "Fecha inicio",
    accessorFn: (assignment) => assignment.start_date,
    cell: ({ row }) => displayDate(row.original.start_date),
  },
  {
    id: "end_date",
    header: "Fecha fin",
    accessorFn: (assignment) => assignment.end_date,
    cell: ({ row }) => displayDate(row.original.end_date),
  },
  {
    id: "status",
    header: LABEL_VIGENTE,
    accessorFn: (assignment) => (assignment.end_date ? LABEL_NO : LABEL_YES),
    cell: ({ row }) => (
      <Badge variant={!row.original.end_date ? "success" : "secondary"}>
        {!row.original.end_date ? LABEL_YES : LABEL_NO}
      </Badge>
    ),
  },
];

export function PosAssignmentsTable({
  assignments,
}: {
  assignments: PointOfSaleAssignmentDto[];
}) {
  return (
    <DataTable
      columns={columns}
      data={assignments}
      emptyMessage="No hay puntos de venta asignados."
    />
  );
}
