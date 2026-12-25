import { getCurrentUser } from "@/lib/currentUser"
import { clinicGreeting } from "@/lib/greeting"
import { getMyStats } from "@/services/dashboard.services"
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query"

interface DashboardProps {
  greeting: string
  dateLabel: string
  name?: string
}

/**
 * Server wrapper shared by the three dashboards: prefetches GET /stats (in parallel with the
 * cached current user) so the page arrives with data instead of a loading skeleton.
 */
const DashboardPage = async ({
  role,
  Content,
}: {
  role: "admin" | "doctor" | "patient"
  Content: React.ComponentType<DashboardProps>
}) => {
  const queryClient = new QueryClient()
  const [user] = await Promise.all([
    getCurrentUser(),
    // errors are swallowed here; the client query retries and shows an error state
    queryClient.prefetchQuery({ queryKey: ["dashboard-stats", role], queryFn: () => getMyStats() }),
  ])
  const { greeting, dateLabel } = clinicGreeting()

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Content greeting={greeting} dateLabel={dateLabel} name={user?.name} />
    </HydrationBoundary>
  )
}

export default DashboardPage
