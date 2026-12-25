import { Skeleton } from "@/components/ui/skeleton"

const PublicLoading = () => (
  <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading">
    <Skeleton className="h-10 w-72" />
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-56 rounded-2xl" />
      ))}
    </div>
  </div>
)

export default PublicLoading
