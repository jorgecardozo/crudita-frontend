"use client";

import type { VisibilityState } from "@tanstack/react-table";
import { Users } from "lucide-react";
import { useState } from "react";
import { ColumnsToggle } from "@/components/design-system/data-table/columns-toggle";
import { ApiErrorBanner } from "@/components/shared/api-error-banner";
import { FilterPanel } from "@/components/shared/filter-panel";
import { PageHeader } from "@/components/shared/page-header";
import type { ActionErrorType, SupervisorRow } from "@/lib/types";
import { supervisorColumns } from "./columns";
import { SUPERVISOR_FILTERS } from "./supervisor-filters";
import { SupervisorsTable } from "./supervisors-table";

/**
 * FilterPanel and SupervisorsTable are independent client components (the
 * page that renders them is an async Server Component, so neither can be a
 * descendant of the other) -- this owns columnVisibility itself and hands
 * the SAME state down to both, so FilterPanel can render its ColumnsToggle
 * right next to Filtros. Earlier versions threaded the live react-table
 * instance across that sibling boundary instead (a DOM portal, then an
 * onTableReady callback + forced re-render) and both hit real
 * synchronization bugs -- react-table hands back the same mutated object
 * every time, so neither approach reliably noticed a later toggle. Plain
 * lifted state has no such race: both sides just read the same prop.
 */
export function SupervisorsPanel({
  data,
  error,
}: {
  data: SupervisorRow[];
  error?: { message: string; errorType?: ActionErrorType };
}) {
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  return (
    <>
      <PageHeader
        eyebrow="Gestión de Personal"
        title="Supervisores"
        description="Consultá la información de los supervisores"
        icon={Users}
      />
      <FilterPanel
        filters={SUPERVISOR_FILTERS}
        filterBarActions={
          <ColumnsToggle
            columns={supervisorColumns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
          />
        }
      />
      {error && (
        <ApiErrorBanner message={error.message} errorType={error.errorType} />
      )}
      <SupervisorsTable
        data={data}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={setColumnVisibility}
      />
    </>
  );
}
