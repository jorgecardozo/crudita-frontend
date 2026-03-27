
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { Supervisor } from "@/lib/types";
import { SortableHeader } from "@/components/ui/data-table/sortable-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, ToggleLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

function SupervisorActions({ supervisor }: { supervisor: Supervisor }) {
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
          onClick={() => router.push(`/supervisors/${supervisor.id}/edit`)}
        >
          <Pencil className="mr-2 size-3.5" />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            // TODO: Replace with real server action → toggleSupervisorStatus
            toast.success(
              supervisor.status === "ACTIVE"
                ? `Supervisor ${supervisor.lastName} inactivado`
                : `Supervisor ${supervisor.lastName} activado`,
            );
          }}
        >
          <ToggleLeft className="mr-2 size-3.5" />
          {supervisor.status === "ACTIVE" ? "Inactivar" : "Activar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const supervisorColumns: ColumnDef<Supervisor>[] = [
  {
    accessorKey: "fileNumber",
    header: ({ column }) => (
      <SortableHeader column={column} label="Legajo" />
    ),
  },
  {
    accessorKey: "lastName",
    header: ({ column }) => (
      <SortableHeader column={column} label="Apellido/s" />
    ),
  },
  {
    accessorKey: "firstName",
    header: ({ column }) => (
      <SortableHeader column={column} label="Nombre/s" />
    ),
  },
  {
    accessorKey: "manager",
    header: "Gerente",
    cell: ({ row }) => {
      const mgr = row.original.manager;
      return `${mgr.lastName}, ${mgr.firstName}`;
    },
  },
  {
    accessorKey: "status",
    header: "Estado",
    cell: ({ row }) => {
      const active = row.original.status === "ACTIVE";
      return (
        <Badge variant={active ? "default" : "secondary"}>
          {active ? "Activo" : "Inactivo"}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row }) => <SupervisorActions supervisor={row.original} />,
  },
];



