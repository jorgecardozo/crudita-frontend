import "@tanstack/react-table";

declare module "@tanstack/react-table" {
  interface ColumnMeta<_TData, _TValue> {
    /** Plain-text display name for this column, used wherever a header's
     * own `header` render function (e.g. SortableHeader) isn't readable as
     * text -- the "Columnas" show/hide menu, for one. */
    label?: string;
  }
}
