"use client";

// Types
import type { FilterField } from "@/components/shared/unified-filter-bar";
// Utils
import {
  STATUS_FILTER_OPTIONS,
  STATUS_FILTER_VALUES,
} from "@/lib/status-filter.constants";

export const SUPERVISOR_FILTERS: FilterField[] = [
  {
    key: "query",
    label: "Buscar",
    type: "text",
    placeholder: "Buscar por nombre, apellido o legajo…",
  },
  {
    key: "status",
    label: "Estado",
    type: "select",
    options: [...STATUS_FILTER_OPTIONS],
    defaultValue: STATUS_FILTER_VALUES.ALL,
  },
];
