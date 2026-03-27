
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { PointOfSale } from "@/lib/types";
import { SortableHeader } from "@/components/ui/data-table/sortable-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, ToggleLeft, UserRoundCog } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

function PointOfSaleActions({ pos }: { pos: PointOfSale }) {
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
          onClick={() => router.push(`/points-of-sale/${pos.id}/edit`)}
        >
          <Pencil className="mr-2 size-3.5" />
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            // TODO: Replace with real assign-officer flow
            toast.info("Funcionalidad de asignación de oficial próximamente.");
          }}
        >
          <UserRoundCog className="mr-2 size-3.5" />
          Asignar Oficial
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            // TODO: Replace with real server action → togglePointOfSaleStatus
            toast.success(
              pos.status === "ACTIVE"
                ? `Punto de venta ${pos.businessName} inhabilitado`
                : `Punto de venta ${pos.businessName} habilitado`,
            );
          }}
        >
          <ToggleLeft className="mr-2 size-3.5" />
          {pos.status === "ACTIVE" ? "Inhabilitar" : "Habilitar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const pointOfSaleColumns: ColumnDef<PointOfSale>[] = [
  {
    accessorKey: "channel",
    header: ({ column }) => (
      <SortableHeader column={column} label="Canal" />
    ),
  },
  {
    accessorKey: "prescriptorCode",
    header: ({ column }) => (
      <SortableHeader column={column} label="Prescriptor" />
    ),
  },
  {
    accessorKey: "cuit",
    header: "CUIT",
  },
  {
    accessorKey: "businessName",
    header: ({ column }) => (
      <SortableHeader column={column} label="Razón Social" />
    ),
  },
  {
    accessorKey: "province",
    header: "Provincia",
  },
  {
    accessorKey: "officer",
    header: "Oficial",
    cell: ({ row }) => {
      const off = row.original.officer;
      return off ? `${off.lastName}, ${off.firstName}` : "—";
    },
  },
  {
    accessorKey: "supervisor",
    header: "Supervisor",
    cell: ({ row }) => {
      const sup = row.original.supervisor;
      return sup ? `${sup.lastName}, ${sup.firstName}` : "—";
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
    cell: ({ row }) => <PointOfSaleActions pos={row.original} />,
  },
];



