
"use client";

import type { FilterField } from "@/components/shared/unified-filter-bar";

export const OFFICER_FILTERS: FilterField[] = [
  {
    key: "lastName",
    label: "Apellido",
    type: "text",
    placeholder: "Buscar por apellido…",
  },
  {
    key: "fileNumber",
    label: "Legajo",
    type: "text",
    placeholder: "Buscar por legajo…",
  },
  {
    key: "supervisor",
    label: "Supervisor",
    type: "text",
    placeholder: "Buscar por supervisor…",
  },
  {
    key: "status",
    label: "Estado",
    type: "select",
    options: [
      { label: "Activo", value: "ACTIVE" },
      { label: "Inactivo", value: "INACTIVE" },
    ],
    defaultValue: "ACTIVE",
  },
];



