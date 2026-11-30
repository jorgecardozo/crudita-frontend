export const STATUS_FILTER_VALUES = {
  ALL: "ALL",
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;

export type StatusFilterValue =
  (typeof STATUS_FILTER_VALUES)[keyof typeof STATUS_FILTER_VALUES];

export const STATUS_FILTER_OPTIONS = [
  { label: "Todos", value: STATUS_FILTER_VALUES.ALL },
  { label: "Activo", value: STATUS_FILTER_VALUES.ACTIVE },
  { label: "Inactivo", value: STATUS_FILTER_VALUES.INACTIVE },
] as const;
