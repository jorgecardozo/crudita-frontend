import { Suspense } from "react";
import { Typography } from "@/components/design-system/typography";
import { STATUS_FILTER_VALUES } from "@/lib/status-filter.constants";
import { getSupervisorsForCombobox } from "../supervisors/actions";
import { getOfficersAction } from "./actions";
import { OfficersPanel } from "./components/officers-panel";

export default async function OfficersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  const filters: Record<string, string | undefined> = {
    status:
      typeof params.status === "string"
        ? params.status
        : STATUS_FILTER_VALUES.ALL,
    query: typeof params.query === "string" ? params.query : undefined,
  };

  const [result, supervisorResult] = await Promise.all([
    getOfficersAction(filters),
    getSupervisorsForCombobox(),
  ]);
  const data = result.success ? result.data : [];

  return (
    <section className="flex flex-1 flex-col gap-4">
      <Suspense
        fallback={
          <div className="flex items-center justify-between">
            <Typography variant="h1">Oficiales</Typography>
          </div>
        }
      >
        <OfficersPanel
          data={data}
          supervisorOptions={
            supervisorResult.success ? supervisorResult.data : []
          }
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
