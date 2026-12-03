// Components
import { DetailHeaderSkeleton } from "@/components/shared/detail-header-skeleton";
import { SectionSkeleton } from "@/components/shared/detail-section";
import { TableSkeleton } from "@/components/shared/table-skeleton";

export default function Loading() {
  return (
    <div className="space-y-4">
      <DetailHeaderSkeleton />

      <div className="grid items-stretch gap-4 lg:grid-cols-3">
        <SectionSkeleton rows={8} className="h-full" />
        <SectionSkeleton rows={5} className="h-full" />
        <div className="flex flex-col gap-4">
          <SectionSkeleton rows={1} />
          <SectionSkeleton rows={3} className="flex-1" />
        </div>
      </div>

      <SectionSkeleton>
        <TableSkeleton rows={4} columns={4} withHeader={false} />
      </SectionSkeleton>
    </div>
  );
}
