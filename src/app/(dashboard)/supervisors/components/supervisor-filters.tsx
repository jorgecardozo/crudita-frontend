
import type { FilterField } from "@/components/shared/unified-filter-bar";

export const SUPERVISOR_FILTERS: FilterField[] = [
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



