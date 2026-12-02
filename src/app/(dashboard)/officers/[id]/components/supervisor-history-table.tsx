"use client";

// Libraries
import type { ColumnDef } from "@tanstack/react-table";
// Components
import { Badge } from "@/components/design-system/badge";
import { DataTable } from "@/components/design-system/data-table/data-table";
// Types
import type { UserGrpcDto, UserRelationDto } from "@/lib/types";
// Libs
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

function supervisorOf(assignment: UserRelationDto) {
  return assignment.related_user ?? assignment.user;
}

const columns: ColumnDef<UserRelationDto>[] = [
  {
    id: "supervisor",
    header: "Supervisor",
    meta: { label: "Supervisor" },
    accessorFn: (assignment) => fullName(supervisorOf(assignment)),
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

export function SupervisorHistoryTable({
  assignments,
}: {
  assignments: UserRelationDto[];
}) {
  return (
    <DataTable
      columns={columns}
      data={assignments}
      emptyMessage="Sin historial."
      pageParam="sup_page"
      sizeParam="sup_size"
    />
  );
}
