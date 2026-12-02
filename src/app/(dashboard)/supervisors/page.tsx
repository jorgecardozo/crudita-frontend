import { Suspense } from "react";
import { Typography } from "@/components/design-system/typography";
import { STATUS_FILTER_VALUES } from "@/lib/status-filter.constants";
import { getSupervisorsAction } from "./actions";
import { SupervisorsPanel } from "./components/supervisors-panel";

export default async function SupervisorsPage({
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

  const result = await getSupervisorsAction(filters);
  const data = result.success ? result.data : [];

  return (
    <section className="flex flex-1 flex-col gap-4">
      <Suspense
        fallback={
          <div className="flex items-center justify-between">
            <Typography variant="h1">Supervisores</Typography>
          </div>
        }
      >
        <SupervisorsPanel
          data={data}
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
