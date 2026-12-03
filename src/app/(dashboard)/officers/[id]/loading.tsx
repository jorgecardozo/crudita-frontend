// Components
import { DetailHeaderSkeleton } from "@/components/shared/detail-header-skeleton";
import { SectionSkeleton } from "@/components/shared/detail-section";
import { TableSkeleton } from "@/components/shared/table-skeleton";

export default function Loading() {
  return (
    <div className="space-y-4">
      <DetailHeaderSkeleton />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionSkeleton rows={7} />
        <div className="lg:col-span-2">
          <SectionSkeleton className="h-full">
            <TableSkeleton rows={4} columns={4} withHeader={false} />
          </SectionSkeleton>
        </div>
      </div>

      <SectionSkeleton>
        <TableSkeleton rows={5} columns={5} withHeader={false} />
      </SectionSkeleton>
    </div>
  );
}
