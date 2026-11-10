import { SkeletonLoader } from "@/components/ui";

export default function PortalLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading workspace">
      <SkeletonLoader className="h-12 w-56" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SkeletonLoader className="h-32" />
        <SkeletonLoader className="h-32" />
      </div>
      <SkeletonLoader className="h-72 w-full" />
    </div>
  );
}
