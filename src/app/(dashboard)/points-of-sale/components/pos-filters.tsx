// Utils

// Types
import type { FilterField } from "@/components/shared/unified-filter-bar";
import {
  STATUS_FILTER_OPTIONS,
  STATUS_FILTER_VALUES,
} from "@/lib/status-filter.constants";

export const POS_FILTERS: FilterField[] = [
  {
    key: "query",
    label: "Búsqueda",
    type: "text",
    placeholder: "CUIT, razón social, código…",
  },
  {
    key: "status",
    label: "Estado",
    type: "select",
    options: [...STATUS_FILTER_OPTIONS],
    defaultValue: STATUS_FILTER_VALUES.ALL,
  },
];
