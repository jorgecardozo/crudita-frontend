"use client";

import type { VisibilityState } from "@tanstack/react-table";
import { Plus, Store } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/design-system/badge";
import { Button } from "@/components/design-system/button";
import type { ComboboxOption } from "@/components/design-system/combobox";
import { ColumnsToggle } from "@/components/design-system/data-table/columns-toggle";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/design-system/sheet";
import { Switch } from "@/components/design-system/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/design-system/tooltip";
import { ApiErrorBanner } from "@/components/shared/api-error-banner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FilterPanel } from "@/components/shared/filter-panel";
import { PageHeader } from "@/components/shared/page-header";
import type { ActionErrorType, PointOfSaleDto } from "@/lib/types";
import { togglePointOfSaleStatusAction } from "../actions";
import { AssignOfficerForm } from "./assign-officer-form";
import { getPointOfSaleColumns } from "./columns";
import { POS_FILTERS } from "./pos-filters";
import { PointOfSaleForm } from "./pos-form";
import { PointsOfSaleTable } from "./pos-table";

/**
 * FilterPanel and PointsOfSaleTable are independent client components (the
 * page that renders them is an async Server Component, so neither can be a
 * descendant of the other) -- this owns columnVisibility itself and hands
 * the SAME state down to both, so FilterPanel can render its ColumnsToggle
 * right next to Filtros. See SupervisorsPanel for why this isn't threading
 * the live react-table instance across that boundary instead.
 */
type SheetState =
  | { mode: "create" }
  | { mode: "edit"; pos: PointOfSaleDto }
  | { mode: "assign-officer"; pos: PointOfSaleDto };

// "officer-<id>" keeps assign-officer on the same single "sheet" param as
// create/edit instead of a second query param -- one param to read back
// out of a shared link, same reasoning the comment below already gives
// for why this is URL-driven at all.
const ASSIGN_OFFICER_PREFIX = "officer-";

export function PointsOfSalePanel({
  data,
  pageCount,
  currentPage,
  pageSize,
  allowMultipleDocuments,
  groupOptions,
  allianceOptions,
  provinceOptions,
  officerOptions,
  error,
}: {
  data: PointOfSaleDto[];
  pageCount: number;
  currentPage: number;
  pageSize: number;
  allowMultipleDocuments: boolean;
  groupOptions: ComboboxOption[];
  allianceOptions: ComboboxOption[];
  provinceOptions: ComboboxOption[];
  officerOptions: ComboboxOption[];
  error?: { message: string; errorType?: ActionErrorType };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  // URL-driven, not local state: a "sheet" query param (?sheet=new or
  // ?sheet=<id>) so sharing the link reopens the SAME create/edit panel for
  // whoever opens it, the same way page/size/filters already do. Reading
  // it back out of data (the current page's rows) means a shared link only
  // resolves correctly when it also carries the page/filter params that
  // made that row part of `data` in the first place -- true for any link
  // copied straight from the address bar, since those are already there.
  const sheetParam = searchParams.get("sheet");
  const sheetState: SheetState | null =
    sheetParam === "new"
      ? { mode: "create" }
      : sheetParam?.startsWith(ASSIGN_OFFICER_PREFIX)
        ? (() => {
            const id = sheetParam.slice(ASSIGN_OFFICER_PREFIX.length);
            const pos = data.find((p) => String(p.id) === id);
            return pos ? { mode: "assign-officer" as const, pos } : null;
          })()
        : sheetParam
          ? (() => {
              const pos = data.find((p) => String(p.id) === sheetParam);
              return pos ? { mode: "edit" as const, pos } : null;
            })()
          : null;
  // Clicking a row has to swap this panel's content, not dismiss it -- so
  // the Sheet is non-modal and this is the one exemption to its own
  // outside-click dismissal: a click that lands inside the table doesn't
  // count as "outside" even though it's outside the Sheet's own DOM.
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const updateSheetParam = (value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("sheet", value);
    else params.delete("sheet");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  const closeSheet = () => updateSheetParam(null);
  const handleSaved = () => {
    closeSheet();
    router.refresh();
  };
  const onAssignOfficerClick = (pos: PointOfSaleDto) =>
    updateSheetParam(`${ASSIGN_OFFICER_PREFIX}${pos.id}`);

  // Same toggle PointOfSaleActions' "Inhabilitar"/"Habilitar" menu item
  // runs, duplicated here instead of shared: this one always acts on the
  // Sheet's own currently-open pos, that one on whatever row's dropdown
  // triggered it.
  const [showToggleConfirm, setShowToggleConfirm] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const handleToggleStatus = async () => {
    if (sheetState?.mode !== "edit") return;
    const pos = sheetState.pos;
    setIsTogglingStatus(true);
    try {
      const result = await togglePointOfSaleStatusAction(pos.id, pos.active);
      if (result.success) {
        toast.success(
          pos.active
            ? `Punto de venta "${pos.business_name}" inhabilitado`
            : `Punto de venta "${pos.business_name}" habilitado`,
        );
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error al cambiar el estado del punto de venta.");
    } finally {
      setIsTogglingStatus(false);
      setShowToggleConfirm(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: onAssignOfficerClick is a fresh closure every render but only ever calls the stable updateSheetParam -- including it would recompute columns every render for no behavioral difference.
  const columns = useMemo(
    () => getPointOfSaleColumns(allowMultipleDocuments, onAssignOfficerClick),
    [allowMultipleDocuments],
  );

  return (
    <>
      <PageHeader
        eyebrow="Red Comercial"
        title="Puntos de Venta"
        description="Consultá la información de los puntos de venta"
        icon={Store}
        action={
          <Button
            size="sm"
            className="gap-1"
            onClick={() => updateSheetParam("new")}
          >
            <Plus className="h-4 w-4" />
            Nuevo
          </Button>
        }
      />
      <FilterPanel
        filters={POS_FILTERS}
        filterBarActions={
          <ColumnsToggle
            columns={columns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
          />
        }
      />
      {error && (
        <ApiErrorBanner message={error.message} errorType={error.errorType} />
      )}
      <div ref={tableContainerRef} className="flex flex-1 flex-col">
        <PointsOfSaleTable
          data={data}
          pageCount={pageCount}
          currentPage={currentPage}
          pageSize={pageSize}
          allowMultipleDocuments={allowMultipleDocuments}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          onRowClick={(pos) => updateSheetParam(String(pos.id))}
          onAssignOfficerClick={onAssignOfficerClick}
        />
      </div>

      <Sheet
        open={sheetState !== null}
        onOpenChange={(open) => {
          if (!open) closeSheet();
        }}
      >
        <SheetContent
          onInteractOutside={(e) => {
            const target = e.target as Node;
            if (tableContainerRef.current?.contains(target)) {
              e.preventDefault();
              return;
            }
            // The Sheet is non-modal (see sheet.tsx) so it dismisses on
            // any outside pointer/focus event by default -- but a
            // ConfirmDialog opened FROM INSIDE it (status toggle below,
            // AssignOfficerForm's own "Confirmar Asignación") is a modal
            // AlertDialog rendered in a separate portal. Opening it moves
            // focus there, which this Sheet would otherwise read as focus
            // having left it and close itself right under the confirm
            // dialog.
            if (
              (target as Element)?.closest?.(
                '[data-slot="alert-dialog-overlay"], [data-slot="alert-dialog-content"], [data-slot="dialog-overlay"], [data-slot="dialog-content"]',
              )
            ) {
              e.preventDefault();
            }
          }}
        >
          <SheetHeader>
            {/* Always stacked, not row-above-@lg: a row forces the
                title and the badges group to divide ONE row's width
                between them, so anywhere short of the panel's widest
                sizes left too little room for the badges to lay out on
                their own line -- they'd wrap internally while the
                title (still single-line, to their left) landed
                centered across those wrapped lines, reading as a
                disorganized mess. Always stacking gives each its own
                full-width row -- all the room the badges group could
                ever need, at any panel width. */}
            <div className="flex flex-col gap-2 pr-8">
              <SheetTitle>
                {sheetState?.mode === "create"
                  ? "Puntos de Venta / Nuevo"
                  : sheetState?.mode === "assign-officer"
                    ? "Puntos de Venta / Asignar Oficial"
                    : "Puntos de Venta / Editar"}
              </SheetTitle>
              {(sheetState?.mode === "edit" ||
                sheetState?.mode === "assign-officer") && (
                // flex-wrap on this row too, not just the name/code
                // group below: the status badge + switch are grouped
                // together (see the comment on that div) precisely so
                // that if this ROW itself wraps at the panel's
                // narrowest width, that pair moves to its own line as
                // ONE unit instead of splitting apart.
                <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="blue">{sheetState.pos.business_name}</Badge>
                    <Badge variant="outline">
                      Código {sheetState.pos.code}
                    </Badge>
                  </div>
                  {sheetState.mode === "edit" && (
                    // Status badge + switch share this div (instead of
                    // the badge living in the name/code group above,
                    // opposite the switch) so they never separate --
                    // previously, once the badges wrapped onto two
                    // lines, items-center on the outer row centered the
                    // switch against the WHOLE wrapped block, landing
                    // it nowhere near "Activo"/"Inactivo", the one
                    // badge it's actually paired with.
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={sheetState.pos.active ? "success" : "neutral"}
                        className="min-w-20"
                      >
                        {sheetState.pos.active ? "Activo" : "Inactivo"}
                      </Badge>
                      <Tooltip>
                        {/* asChild directly on the Switch would make
                          TooltipTrigger's own data-state (open/closed)
                          overwrite Switch's data-state (checked/
                          unchecked) on that SAME button -- both compose
                          via Slot onto one element, and Tooltip's copy
                          wins, so data-[state=checked]:bg-emerald-600
                          silently stopped matching. Wrapping in a plain
                          span gives Tooltip its own element to stamp. */}
                        <TooltipTrigger asChild>
                          <span className="inline-flex">
                            <Switch
                              checked={sheetState.pos.active}
                              disabled={isTogglingStatus}
                              onCheckedChange={() => setShowToggleConfirm(true)}
                              className="data-[state=checked]:bg-emerald-600"
                              aria-label={
                                sheetState.pos.active
                                  ? "Inhabilitar punto de venta"
                                  : "Habilitar punto de venta"
                              }
                            />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">
                          {sheetState.pos.active
                            ? "Inhabilitar punto de venta"
                            : "Habilitar punto de venta"}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  )}
                </div>
              )}
            </div>
            <SheetDescription>
              {sheetState?.mode === "create"
                ? "Complete los datos para dar de alta un punto de venta."
                : ""}
            </SheetDescription>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-6 pb-6">
            {sheetState?.mode === "create" && (
              <PointOfSaleForm
                key="create"
                mode="create"
                groupOptions={groupOptions}
                allianceOptions={allianceOptions}
                provinceOptions={provinceOptions}
                allowMultipleDocuments={allowMultipleDocuments}
                onSuccess={handleSaved}
                onCancel={closeSheet}
              />
            )}
            {sheetState?.mode === "edit" && (
              <PointOfSaleForm
                key={sheetState.pos.id}
                mode="edit"
                posId={sheetState.pos.id}
                groupOptions={groupOptions}
                allianceOptions={allianceOptions}
                provinceOptions={provinceOptions}
                allowMultipleDocuments={allowMultipleDocuments}
                documents={sheetState.pos.documents}
                defaultValues={toFormValues(sheetState.pos)}
                onSuccess={handleSaved}
                onCancel={closeSheet}
              />
            )}
            {sheetState?.mode === "assign-officer" && (
              <AssignOfficerForm
                key={sheetState.pos.id}
                pointOfSaleId={sheetState.pos.id}
                pointOfSaleName={sheetState.pos.business_name}
                pointOfSaleCode={sheetState.pos.code}
                officerOptions={officerOptions}
                onSuccess={handleSaved}
                onCancel={closeSheet}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      {sheetState?.mode === "edit" && (
        <ConfirmDialog
          open={showToggleConfirm}
          onOpenChange={setShowToggleConfirm}
          title={
            sheetState.pos.active
              ? "Inhabilitar Punto de Venta"
              : "Habilitar Punto de Venta"
          }
          description={
            sheetState.pos.active
              ? `¿Está seguro que desea inhabilitar el punto de venta "${sheetState.pos.business_name}" (código ${sheetState.pos.code})?`
              : `¿Está seguro que desea habilitar el punto de venta "${sheetState.pos.business_name}" (código ${sheetState.pos.code})?`
          }
          confirmLabel={sheetState.pos.active ? "Inhabilitar" : "Habilitar"}
          variant={sheetState.pos.active ? "destructive" : "default"}
          onConfirm={handleToggleStatus}
          isPending={isTogglingStatus}
        />
      )}
    </>
  );
}

function toFormValues(pos: PointOfSaleDto) {
  return {
    code: String(pos.code),
    type: pos.type as
      | "TERMINAL"
      | "SUCURSAL"
      | "CONCESIONARIO"
      | "COMERCIALIZADORA",
    cuit: pos.cuit,
    groupId: pos.group ? String(pos.group.id) : "",
    allianceId: pos.alliance ? String(pos.alliance.id) : undefined,
    businessName: pos.business_name,
    businessUnit: pos.business_unit,
    vehicleKind: pos.vehicle_kind as
      | "AUTOS"
      | "MOTOS"
      | "PESADOS"
      | "AGRO"
      | "LIVIANOS"
      | "PESADOS_AGRO"
      | "SUCURSAL"
      | "OTROS",
    isMkp: pos.is_mkp,
    isVivere: pos.is_vivere,
    isKaizen: pos.is_kaizen,
    contactInformation: {
      provinceId: pos.contact_information?.province?.id
        ? String(pos.contact_information.province.id)
        : "",
      localityId: pos.contact_information?.locality?.id
        ? String(pos.contact_information.locality.id)
        : "",
      address: pos.contact_information?.address ?? "",
      phone: pos.contact_information?.phone ?? "",
      contactName: pos.contact_information?.contact_name ?? "",
      contactEmail: pos.contact_information?.contact_email ?? "",
      zipCode: pos.contact_information?.zip_code ?? "",
      areaCode: pos.contact_information?.area_code ?? "",
    },
  };
}
