import "@tanstack/react-table";

declare module "@tanstack/react-table" {
  interface ColumnMeta<_TData, _TValue> {
    /** Plain-text display name for this column -- the single source every
     * header cell reads from (DraggableTableHead renders it directly, no
     * per-column `header` render prop needed anymore), plus the "Columnas"
     * show/hide menu. */
    label?: string;
  }
}
