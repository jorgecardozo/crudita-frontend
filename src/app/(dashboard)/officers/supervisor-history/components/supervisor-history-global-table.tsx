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
import type { UserGrpcDto, UserRelationDto } from "@/lib/types";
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
 * Same shape officer.service.ts's fetchOfficerSupervisors already returns
 * (user = the officer, related_user = the supervisor) — this is the global
 * version flattened across every officer, so it adds an "Oficial" column
 * the per-record table doesn't need.
 */
const columns: ColumnDef<UserRelationDto>[] = [
  {
    id: "officer",
    header: "Oficial",
    meta: { label: "Oficial" },
    accessorFn: (assignment) => fullName(assignment.user),
    cell: ({ row }) =>
      row.original.user ? (
        <Link
          className="text-lupita-blue hover:underline"
          href={ROUTES.OFFICER_DETAIL(row.original.user.id)}
        >
          {fullName(row.original.user)}
        </Link>
      ) : (
        "—"
      ),
  },
  {
    id: "supervisor",
    header: "Supervisor",
    meta: { label: "Supervisor" },
    accessorFn: (assignment) => fullName(assignment.related_user),
  },
  {
    id: "start_date",
    header: "Fecha inicio",
    meta: { label: "Fecha inicio" },
    accessorFn: (assignment) => assignment.start_date,
    cell: ({ row }) => displayDate(row.original.start_date),
  },
  {
    id: "end_date",
    header: "Fecha fin",
    meta: { label: "Fecha fin" },
    accessorFn: (assignment) => assignment.end_date,
    cell: ({ row }) => displayDate(row.original.end_date),
  },
  {
    id: "status",
    header: LABEL_VIGENTE,
    meta: { label: LABEL_VIGENTE },
    accessorFn: (assignment) => (assignment.end_date ? LABEL_NO : LABEL_YES),
    cell: ({ row }) => (
      <Badge variant={!row.original.end_date ? "success" : "secondary"}>
        {!row.original.end_date ? LABEL_YES : LABEL_NO}
      </Badge>
    ),
  },
];

export function SupervisorHistoryGlobalTable({
  data,
}: {
  data: UserRelationDto[];
}) {
  return (
    <DataTable columns={columns} data={data} emptyMessage="Sin historial." />
  );
}
