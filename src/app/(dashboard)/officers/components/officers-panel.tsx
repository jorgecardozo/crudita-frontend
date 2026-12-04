"use client";

import type { VisibilityState } from "@tanstack/react-table";
import { UserCog } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Badge } from "@/components/design-system/badge";
import type { ComboboxOption } from "@/components/design-system/combobox";
import { ColumnsToggle } from "@/components/design-system/data-table/columns-toggle";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/design-system/sheet";
import { ApiErrorBanner } from "@/components/shared/api-error-banner";
import { FilterPanel } from "@/components/shared/filter-panel";
import { PageHeader } from "@/components/shared/page-header";
import { withCurrentOption } from "@/lib/combobox-options";
import type { ActionErrorType, OfficerRow } from "@/lib/types";
import { getOfficerColumns } from "./columns";
import { OFFICER_FILTERS } from "./officer-filters";
import { OfficersTable } from "./officers-table";
import { ReassignSupervisorForm } from "./reassign-supervisor-form";

/**
 * FilterPanel and OfficersTable are independent client components (the
 * page that renders them is an async Server Component, so neither can be a
 * descendant of the other) -- this owns columnVisibility itself and hands
 * the SAME state down to both, so FilterPanel can render its ColumnsToggle
 * right next to Filtros. See SupervisorsPanel for why this isn't threading
 * the live react-table instance across that boundary instead.
 */
export function OfficersPanel({
  data,
  supervisorOptions,
  error,
}: {
  data: OfficerRow[];
  supervisorOptions: ComboboxOption[];
  error?: { message: string; errorType?: ActionErrorType };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  // URL-driven (?sheet=<officerId>), not local state -- same reasoning as
  // PointsOfSalePanel: sharing the link reopens this same officer's sheet
  // for whoever opens it. The Supervisor cell for every officer, not a
  // whole-row click -- see columns.tsx: clicking it opens this same sheet
  // for that officer, reactively swapping if a different officer's
  // Supervisor cell is clicked while already open, same non-modal pattern
  // as Points of Sale.
  const sheetParam = searchParams.get("sheet");
  const sheetOfficer: OfficerRow | null = sheetParam
    ? (data.find((o) => String(o.id) === sheetParam) ?? null)
    : null;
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

  // Keeps the officer's current supervisor selectable even when filtered
  // out of the shared options list (e.g. no longer CONFIRMADO), so the
  // combobox stays preselected instead of silently falling back empty.
  const officerSupervisorOptions = sheetOfficer
    ? withCurrentOption(
        supervisorOptions,
        sheetOfficer.currentSupervisorId,
        sheetOfficer.supervisorName,
      )
    : supervisorOptions;

  return (
    <>
      <PageHeader
        eyebrow="Gestión de Personal"
        title="Oficiales"
        description="Consultá la información de los oficiales comerciales"
        icon={UserCog}
      />
      <FilterPanel
        filters={OFFICER_FILTERS}
        filterBarActions={
          <ColumnsToggle
            columns={getOfficerColumns(() => {})}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
          />
        }
      />
      {error && (
        <ApiErrorBanner message={error.message} errorType={error.errorType} />
      )}
      <div ref={tableContainerRef} className="flex flex-1 flex-col">
        <OfficersTable
          data={data}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          onSupervisorClick={(officer) => updateSheetParam(String(officer.id))}
        />
      </div>

      <Sheet
        open={sheetOfficer !== null}
        onOpenChange={(open) => {
          if (!open) closeSheet();
        }}
      >
        <SheetContent
          onInteractOutside={(e) => {
            if (tableContainerRef.current?.contains(e.target as Node)) {
              e.preventDefault();
            }
          }}
        >
          <SheetHeader>
            {/* Always stacked, not sharing one row: a row forces the
                title and the badges group to divide its width between
                them, and anywhere short of the panel's widest sizes
                left too little room for both -- see the identical fix
                (and its full reasoning) on points-of-sale-panel.tsx's
                own Sheet header. */}
            <div className="flex flex-col gap-2 pr-8">
              <SheetTitle>
                {sheetOfficer?.currentSupervisorId
                  ? "Oficiales / Cambiar Supervisor"
                  : "Oficiales / Asignar Supervisor"}
              </SheetTitle>
              {sheetOfficer && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="blue">
                    {sheetOfficer.lastName}, {sheetOfficer.firstName}
                  </Badge>
                  <Badge variant="outline">Legajo {sheetOfficer.legajo}</Badge>
                </div>
              )}
            </div>
            <SheetDescription />
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            {sheetOfficer && (
              <ReassignSupervisorForm
                key={sheetOfficer.id}
                officerId={sheetOfficer.id}
                officerName={`${sheetOfficer.lastName}, ${sheetOfficer.firstName}`}
                officerLegajo={sheetOfficer.legajo}
                currentSupervisorName={
                  sheetOfficer.supervisorName === "—"
                    ? "Sin supervisor asignado"
                    : sheetOfficer.supervisorName
                }
                currentSupervisorStartDate={sheetOfficer.effectiveDate}
                currentSupervisorId={sheetOfficer.currentSupervisorId}
                supervisorOptions={officerSupervisorOptions}
                onSuccess={handleSaved}
                onCancel={closeSheet}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
