import { Skeleton } from "@/components/ui/skeleton"

/** Shown instantly while a dashboard page loads, instead of a frozen screen. */
const DashboardLoading = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading">
    <div className="space-y-2">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-28 rounded-2xl" />
      ))}
    </div>
    <Skeleton className="h-80 rounded-2xl" />
  </div>
)

export default DashboardLoading
