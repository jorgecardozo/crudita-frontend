
import type { FilterField } from "@/components/shared/unified-filter-bar";

// Points of Sale has many more filters than the other modules.
// For now rendered inline — TODO: add "sheet" mode for overflow filters.
export const POS_FILTERS: FilterField[] = [
  {
    key: "prescriptorCode",
    label: "Prescriptor",
    type: "text",
    placeholder: "Código…",
  },
  {
    key: "cuit",
    label: "CUIT",
    type: "text",
    placeholder: "30-12345678-9",
  },
  {
    key: "businessName",
    label: "Razón Social",
    type: "text",
    placeholder: "Buscar…",
  },
  {
    key: "province",
    label: "Provincia",
    type: "text",
    placeholder: "Buscar…",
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



