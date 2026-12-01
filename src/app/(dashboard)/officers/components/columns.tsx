"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal, Pencil, UserRoundCog } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/data-table/sortable-header";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/lib/routes";
import type { OfficerRow } from "@/lib/types";
import {
  ACTION_ASSIGN_SUPERVISOR,
  ACTION_CHANGE_SUPERVISOR,
} from "@/lib/ui-labels";

function OfficerActions({ officer }: { officer: OfficerRow }) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm">
          <MoreHorizontal className="size-4" />
          <span className="sr-only">Acciones</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => {
            // TODO: Navigate to edit or open edit dialog when backend supports it
            toast.info(
              "Edición de oficial pendiente — datos provenientes de gRPC.",
            );
          }}
        >
          <Pencil className="mr-2 size-3.5" />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push(ROUTES.OFFICER_EDIT(officer.id))}
        >
          <UserRoundCog className="mr-2 size-3.5" />
          {officer.supervisorName
            ? ACTION_CHANGE_SUPERVISOR
            : ACTION_ASSIGN_SUPERVISOR}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const officerColumns: ColumnDef<OfficerRow>[] = [
  {
    accessorKey: "id",
    header: ({ column }) => <SortableHeader column={column} label="DNI" />,
    meta: { label: "DNI" },
  },
  {
    accessorKey: "cuitl",
    header: ({ column }) => <SortableHeader column={column} label="Cuitl" />,
    meta: { label: "Cuitl" },
  },
  {
    accessorKey: "legajo",
    header: ({ column }) => <SortableHeader column={column} label="Legajo" />,
    meta: { label: "Legajo" },
  },
  {
    id: "fullName",
    accessorFn: (row) => `${row.lastName}, ${row.firstName}`,
    header: ({ column }) => (
      <SortableHeader column={column} label="Nombre y apellido" />
    ),
    meta: { label: "Nombre y apellido" },
    cell: ({ row }) => (
      <Link
        className="font-medium text-blue-600 hover:underline"
        href={ROUTES.OFFICER_DETAIL(row.original.id)}
      >
        {row.original.lastName}, {row.original.firstName}
      </Link>
    ),
  },
  {
    accessorKey: "supervisorName",
    header: "Supervisor",
    meta: { label: "Supervisor" },
  },
  {
    accessorKey: "enabled",
    header: "Estado",
    meta: { label: "Estado" },
    cell: ({ row }) => {
      const enabled = row.original.enabled;
      return (
        <Badge variant={enabled ? "success" : "secondary"}>
          {enabled ? "Activo" : "Inactivo"}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    header: "Acciones",
    enableHiding: false,
    cell: ({ row }) => <OfficerActions officer={row.original} />,
  },
];
