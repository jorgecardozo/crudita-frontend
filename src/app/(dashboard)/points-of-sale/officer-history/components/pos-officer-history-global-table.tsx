"use client";

// Libraries
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
// Components
import { Badge } from "@/components/design-system/badge";
import { DataTable } from "@/components/design-system/data-table/data-table";

// Libs
import { ROUTES } from "@/lib/routes";
// Types
import type { PosOfficerHistoryRow, UserGrpcDto } from "@/lib/types";
import { LABEL_NO, LABEL_VIGENTE, LABEL_YES } from "@/lib/ui-labels";

function fullName(user?: UserGrpcDto | null) {
  return user ? `${user.last_name}, ${user.first_name}` : "—";
}

function displayDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es-AR").format(date);
}

/**
 * UserAssignmentDto (what the per-POS endpoint returns) doesn't carry the
 * Point of Sale it belongs to — pos.service.ts's fetchAllPosOfficerHistory
 * attaches it per row (PosOfficerHistoryRow) since this global view spans
 * every POS, unlike the per-record officer-history-table it's modeled on.
 */
const columns: ColumnDef<PosOfficerHistoryRow>[] = [
  {
    id: "pointOfSale",
    header: "Punto de Venta",
    meta: { label: "Punto de Venta" },
    accessorFn: (row) => row.pointOfSale.business_name,
    cell: ({ row }) => (
      <Link
        className="text-lupita-blue hover:underline"
        href={ROUTES.POINT_OF_SALE_DETAIL(row.original.pointOfSale.id)}
      >
        {row.original.pointOfSale.business_name}
      </Link>
    ),
  },
  {
    id: "officer",
    header: "Oficial asignado",
    meta: { label: "Oficial asignado" },
    accessorFn: (row) => fullName(row.assignment.officer),
    cell: ({ row }) =>
      row.original.assignment.officer ? (
        <Link
          className="text-lupita-blue hover:underline"
          href={ROUTES.OFFICER_DETAIL(row.original.assignment.officer.id)}
        >
          {fullName(row.original.assignment.officer)}
        </Link>
      ) : (
        "—"
      ),
  },
  {
    id: "start_date",
    header: "Fecha inicio",
    meta: { label: "Fecha inicio" },
    accessorFn: (row) => row.assignment.start_date,
    cell: ({ row }) => displayDate(row.original.assignment.start_date),
  },
  {
    id: "end_date",
    header: "Fecha fin",
    meta: { label: "Fecha fin" },
    accessorFn: (row) => row.assignment.end_date,
    cell: ({ row }) => displayDate(row.original.assignment.end_date),
  },
  {
    id: "status",
    header: LABEL_VIGENTE,
    meta: { label: LABEL_VIGENTE },
    accessorFn: (row) => (row.assignment.end_date ? LABEL_NO : LABEL_YES),
    cell: ({ row }) => (
      <Badge
        variant={!row.original.assignment.end_date ? "success" : "secondary"}
      >
        {!row.original.assignment.end_date ? LABEL_YES : LABEL_NO}
      </Badge>
    ),
  },
];

export function PosOfficerHistoryGlobalTable({
  data,
}: {
  data: PosOfficerHistoryRow[];
}) {
  return (
    <DataTable columns={columns} data={data} emptyMessage="Sin historial." />
  );
}
