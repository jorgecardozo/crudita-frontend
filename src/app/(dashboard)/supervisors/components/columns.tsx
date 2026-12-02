"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal, Pencil, UserRoundCog } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/design-system/badge";
import { Button } from "@/components/design-system/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/design-system/dropdown-menu";
import { ROUTES } from "@/lib/routes";
import type { SupervisorRow } from "@/lib/types";
import { ACTION_ASSIGN_MANAGER, ACTION_CHANGE_MANAGER } from "@/lib/ui-labels";

function SupervisorActions({ supervisor }: { supervisor: SupervisorRow }) {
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
              "Edición de supervisor pendiente — datos provenientes de gRPC.",
            );
          }}
        >
          <Pencil className="mr-2 size-3.5" />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push(ROUTES.SUPERVISOR_EDIT(supervisor.id))}
        >
          <UserRoundCog className="mr-2 size-3.5" />
          {supervisor.managerName
            ? ACTION_CHANGE_MANAGER
            : ACTION_ASSIGN_MANAGER}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const supervisorColumns: ColumnDef<SupervisorRow>[] = [
  {
    accessorKey: "id",
    meta: { label: "DNI" },
  },
  {
    accessorKey: "cuitl",
    meta: { label: "Cuitl" },
  },
  {
    accessorKey: "legajo",
    meta: { label: "Legajo" },
  },
  {
    id: "fullName",
    accessorFn: (row) => `${row.lastName}, ${row.firstName}`,
    meta: { label: "Nombre y apellido" },
    cell: ({ row }) => `${row.original.lastName}, ${row.original.firstName}`,
  },
  {
    accessorKey: "managerName",
    meta: { label: "Gerente" },
    enableSorting: false,
  },
  {
    accessorKey: "enabled",
    meta: { label: "Estado" },
    enableSorting: false,
    cell: ({ row }) => {
      const enabled = row.original.enabled;
      return (
        <Badge variant={enabled ? "success" : "neutral"} className="min-w-20">
          {enabled ? "Activo" : "Inactivo"}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    meta: { label: "Acciones" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => <SupervisorActions supervisor={row.original} />,
  },
];
