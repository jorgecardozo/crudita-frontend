import { Suspense } from "react";
import { Typography } from "@/components/design-system/typography";
import { getConfig } from "@/lib/config";
import { STATUS_FILTER_VALUES } from "@/lib/status-filter.constants";
import { getOfficersForCombobox } from "../officers/actions";
import {
  getAlliancesForCombobox,
  getGroupsForCombobox,
  getPointsOfSaleAction,
  getProvincesForCombobox,
} from "./actions";
import { PointsOfSalePanel } from "./components/points-of-sale-panel";

export default async function PointsOfSalePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  const active =
    params.status === STATUS_FILTER_VALUES.ACTIVE
      ? true
      : params.status === STATUS_FILTER_VALUES.INACTIVE
        ? false
        : undefined;
  const query = typeof params.query === "string" ? params.query : undefined;
  const page = typeof params.page === "string" ? Number(params.page) : 0;
  const size = typeof params.size === "string" ? Number(params.size) : 10;

  const [
    result,
    { flags },
    groupResult,
    allianceResult,
    provinceResult,
    officerResult,
  ] = await Promise.all([
    getPointsOfSaleAction({ active, query, page, size }),
    getConfig(),
    getGroupsForCombobox(),
    getAlliancesForCombobox(),
    getProvincesForCombobox(),
    getOfficersForCombobox(),
  ]);
  const data = result.success ? result.data : [];
  const totalPages = result.success ? result.totalPages : 0;
  const currentPage = result.success ? result.currentPage : 0;
  // AppConfig FrontFeatureFlags -> allowMultiplePosDocuments. Off by
  // default: a point of sale holds at most one document unless explicitly
  // enabled, without needing a redeploy to toggle either way.
  const allowMultipleDocuments = flags.allowMultiplePosDocuments === true;

  return (
    <section className="flex flex-1 flex-col gap-4">
      <Suspense
        fallback={
          <div className="flex items-center justify-between">
            <Typography variant="h1">Puntos de Venta</Typography>
          </div>
        }
      >
        <PointsOfSalePanel
          data={data}
          pageCount={totalPages}
          currentPage={currentPage}
          pageSize={size}
          allowMultipleDocuments={allowMultipleDocuments}
          groupOptions={groupResult.success ? groupResult.data : []}
          allianceOptions={allianceResult.success ? allianceResult.data : []}
          provinceOptions={provinceResult.success ? provinceResult.data : []}
          officerOptions={officerResult.success ? officerResult.data : []}
          error={
            result.success
              ? undefined
              : { message: result.error, errorType: result.errorType }
          }
        />
      </Suspense>
    </section>
  );
}
