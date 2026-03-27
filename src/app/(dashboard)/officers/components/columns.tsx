
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { Officer } from "@/lib/types";
import { SortableHeader } from "@/components/ui/data-table/sortable-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, ToggleLeft, UserRoundCog } from "lucide-react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

// Actions cell needs hooks → extracted to a component
function OfficerActions({ officer }: { officer: Officer }) {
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
          onClick={() => router.push(`/officers/${officer.id}/edit`)}
        >
          <Pencil className="mr-2 size-3.5" />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            // TODO: Replace with real server action → toggleOfficerStatus
            toast.success(
              officer.status === "ACTIVE"
                ? `Oficial ${officer.lastName} inhabilitado`
                : `Oficial ${officer.lastName} habilitado`,
            );
          }}
        >
          <ToggleLeft className="mr-2 size-3.5" />
          {officer.status === "ACTIVE" ? "Inhabilitar" : "Habilitar"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            // TODO: Replace with real reassign-supervisor flow
            toast.info("Funcionalidad de cambio de supervisor próximamente.");
          }}
        >
          <UserRoundCog className="mr-2 size-3.5" />
          Cambiar Supervisor
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const officerColumns: ColumnDef<Officer>[] = [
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
    accessorKey: "supervisor",
    header: "Supervisor",
    cell: ({ row }) => {
      const sup = row.original.supervisor;
      return `${sup.lastName}, ${sup.firstName}`;
    },
  },
  {
    accessorKey: "effectiveDate",
    header: "Fecha Efectiva",
    cell: ({ row }) =>
      format(new Date(row.original.effectiveDate), "dd/MM/yyyy"),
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
    cell: ({ row }) => <OfficerActions officer={row.original} />,
  },
];



