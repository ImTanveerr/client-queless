import PaymentsTable from "@/components/modules/Admin/PaymentsManagement/PaymentsTable"
import { getPayments, getPaymentSummary } from "@/services/payment.services"
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query"

const PaymentsManagementPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) => {
  const queryParamsObjects = await searchParams

  const queryString = Object.keys(queryParamsObjects)
    .map((key) => {
      const value = queryParamsObjects[key]
      if (value === undefined) return ""
      if (Array.isArray(value)) {
        return value.map((v) => `${encodeURIComponent(key)}=${encodeURIComponent(v)}`).join("&")
      }
      return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
    })
    .filter(Boolean)
    .join("&")

  const queryClient = new QueryClient()

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: ["payments", queryString],
      queryFn: () => getPayments(queryString),
      staleTime: 1000 * 60,
    }),
    queryClient.prefetchQuery({ queryKey: ["payment-summary"], queryFn: getPaymentSummary, staleTime: 1000 * 60 }),
  ])

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PaymentsTable initialQueryString={queryString} />
    </HydrationBoundary>
  )
}

export default PaymentsManagementPage
