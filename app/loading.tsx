import { SkeletonLoader } from "@/components/ui";

export default function Loading() {
  return (
    <main className="min-h-screen p-6" aria-busy="true" aria-label="Loading">
      <SkeletonLoader className="mx-auto h-[28rem] w-full max-w-6xl" />
    </main>
  );
}
