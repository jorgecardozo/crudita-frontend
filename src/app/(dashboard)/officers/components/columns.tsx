"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { Badge } from "@/components/design-system/badge";
import { ROUTES } from "@/lib/routes";
import type { OfficerRow } from "@/lib/types";

/**
 * No "Acciones" column: "Editar Oficial" wasn't a real action (backend has
 * no field-update endpoint yet, see officer-form.tsx's own TODO), and
 * "Cambiar/Asignar Supervisor" now lives on the Supervisor cell itself --
 * clicking the name (or "Asignar supervisor" when there isn't one yet)
 * opens the reassign-supervisor sheet via onSupervisorClick, same side-
 * modal pattern as Points of Sale's row click, just scoped to one cell
 * instead of the whole row.
 */
export function getOfficerColumns(
  onSupervisorClick: (officer: OfficerRow) => void,
): ColumnDef<OfficerRow>[] {
  return [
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
      cell: ({ row }) => (
        <Link
          className="font-medium text-lupita-blue hover:underline"
          href={ROUTES.OFFICER_DETAIL(row.original.id)}
        >
          {row.original.lastName}, {row.original.firstName}
        </Link>
      ),
    },
    {
      accessorKey: "supervisorName",
      meta: { label: "Supervisor" },
      enableSorting: false,
      cell: ({ row }) => (
        <button
          type="button"
          className="cursor-pointer font-medium text-lupita-blue hover:underline"
          onClick={() => onSupervisorClick(row.original)}
        >
          {row.original.supervisorName === "—"
            ? "Asignar supervisor"
            : row.original.supervisorName}
        </button>
      ),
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
  ];
}
