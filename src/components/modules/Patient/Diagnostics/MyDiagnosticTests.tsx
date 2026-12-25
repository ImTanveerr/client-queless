"use client"

import { LabReportLink, LabTestStatusBadge } from "@/components/shared/LabTestStatus"
import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency, formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { getMyDiagnosticTests, payForTestsAction, verifyTestPaymentAction } from "@/services/diagnostic.services"
import { type IDiagnosticOrder } from "@/types/diagnostic.types"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CheckCircle2, CreditCard, FileText, FlaskConical, Info, Loader2, RotateCcw, XCircle } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

const dr = (name: string) => (/^dr\.?\s/i.test(name) ? name : `Dr. ${name}`)

const POLL_INTERVAL_MS = 3000
const MAX_ATTEMPTS = 8

/** After Stripe sends the patient back: confirm the payment (polls briefly while Stripe settles). */
const PaymentConfirmation = ({ sessionId }: { sessionId: string }) => {
  const queryClient = useQueryClient()
  const attempts = useRef(0)

  const { data, error } = useQuery({
    queryKey: ["diagnostic-payment-verification", sessionId],
    queryFn: async () => {
      const result = await verifyTestPaymentAction(sessionId)
      if (!result.success) throw new Error(result.message)
      attempts.current += 1
      return { ...result.data, attempt: attempts.current }
    },
    retry: 1,
    refetchInterval: (query) => {
      const verified = query.state.data
      if (!verified || verified.payment?.status === "PAID") return false
      return verified.attempt < MAX_ATTEMPTS ? POLL_INTERVAL_MS : false
    },
  })

  const paid = data?.payment?.status === "PAID"
  useEffect(() => {
    if (paid) void queryClient.invalidateQueries({ queryKey: ["my-diagnostic-tests"] })
  }, [paid, queryClient])

  if (paid) {
    return (
      <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
        <CheckCircle2 className="h-4 w-4" />
        <AlertTitle>Payment received: {formatCurrency(data.payment?.amount)}</AlertTitle>
        <AlertDescription>Your tests are paid. Show your prescription at the lab when you go for the tests.</AlertDescription>
      </Alert>
    )
  }
  if (error) {
    return (
      <Alert variant="destructive">
        <XCircle className="h-4 w-4" />
        <AlertTitle>Couldn&apos;t confirm the payment</AlertTitle>
        <AlertDescription>{(error as Error).message}. If you were charged, it will show here shortly.</AlertDescription>
      </Alert>
    )
  }
  const gaveUp = data && data.attempt >= MAX_ATTEMPTS
  return (
    <Alert>
      {gaveUp ? <Info className="h-4 w-4" /> : <Loader2 className="h-4 w-4 animate-spin" />}
      <AlertTitle>{gaveUp ? "Payment is still processing" : "Confirming your payment…"}</AlertTitle>
      <AlertDescription>
        {gaveUp ? "Stripe hasn't confirmed it yet. Refresh this page in a minute." : "This usually takes a few seconds."}
      </AlertDescription>
    </Alert>
  )
}

const StatusBadge = ({ order }: { order: IDiagnosticOrder }) => {
  if (order.status === "PAID") return <Badge className="bg-emerald-600 text-white">Paid</Badge>
  if (order.status === "REFUNDED") return <Badge variant="secondary">Refunded</Badge>
  if (order.status === "UNPAID") return <Badge className="bg-amber-500 text-white">Unpaid</Badge>
  return <Badge variant="outline">Pay at the lab</Badge>
}

const OrderCard = ({ order, onPay, paying }: { order: IDiagnosticOrder; onPay: () => void; paying: boolean }) => {
  const canPay = order.status === "UNPAID" && order.total > 0
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b bg-muted/30 py-4">
        <div className="min-w-0">
          <p className="font-semibold">{dr(order.doctor.name)}</p>
          <p className="text-sm text-muted-foreground">
            {order.doctor.designation ? `${order.doctor.designation} · ` : ""}Prescribed {formatDate(order.prescribedAt)}
          </p>
        </div>
        <StatusBadge order={order} />
      </CardHeader>

      <CardContent className="px-0">
        <table className="w-full text-sm">
          <caption className="sr-only">Tests prescribed by {dr(order.doctor.name)} on {formatDate(order.prescribedAt)}</caption>
          <thead>
            <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th scope="col" className="w-10 px-4 py-2 font-medium sm:px-6">#</th>
              <th scope="col" className="py-2 font-medium">Test</th>
              <th scope="col" className="px-4 py-2 text-right font-medium sm:px-6">Price</th>
            </tr>
          </thead>
          <tbody>
            {order.tests.map((test, index) => (
              <tr key={test.id} className="border-b last:border-0">
                <td className="px-4 py-3 align-top text-muted-foreground sm:px-6">{index + 1}</td>
                <td className="py-3 pr-2 align-top">
                  <p className="font-medium">{test.name}</p>
                  {test.category && <p className="text-xs text-muted-foreground">{test.category}</p>}
                  {test.notes && <p className="mt-0.5 text-xs text-muted-foreground">Note: {test.notes}</p>}
                  {order.status !== "REFUNDED" && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <LabTestStatusBadge status={test.status} />
                      {test.hasReport && <LabReportLink testId={test.id} />}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-right align-top tabular-nums sm:px-6">
                  {test.price !== null ? formatCurrency(test.price) : <span className="text-xs text-muted-foreground">At the lab</span>}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t bg-muted/20">
              <th scope="row" colSpan={2} className="px-4 py-3 text-left font-semibold sm:px-6">
                Total{order.tests.length > 1 ? ` (${order.tests.length - order.unpricedCount} tests)` : ""}
              </th>
              <td className="px-4 py-3 text-right text-base font-bold tabular-nums sm:px-6">{formatCurrency(order.total)}</td>
            </tr>
          </tfoot>
        </table>
        {order.unpricedCount > 0 && (
          <p className="border-t px-4 py-2 text-xs text-muted-foreground sm:px-6">
            {order.unpricedCount} test(s) from an older prescription have no listed price. Pay for them at the lab.
          </p>
        )}
      </CardContent>

      {(canPay || order.status === "PAID" || order.status === "REFUNDED") && (
        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t py-4">
          {order.status === "PAID" || order.status === "REFUNDED" ? (
            <>
              {order.status === "PAID" ? (
                <p className="flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="size-4" />
                  Paid {formatCurrency(order.payment?.amount ?? order.total)}
                  {order.payment?.paidAt ? ` on ${formatDate(order.payment.paidAt)}` : ""}
                  {order.payment?.method === "CARD" ? " by card" : order.payment?.method === "CASH" ? " in cash" : ""}
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-sm text-violet-700 dark:text-violet-300">
                  <RotateCcw className="size-4" />
                  Refunded {formatCurrency(order.payment?.amount ?? order.total)}
                  {order.payment?.refundedAt ? ` on ${formatDate(order.payment.refundedAt)}` : ""}
                  {order.payment?.refundReason ? ` · ${order.payment.refundReason}` : ""}
                </p>
              )}
              <Button asChild variant="outline" size="sm">
                <a href={`/api/test-invoices/${encodeURIComponent(order.prescriptionId)}`} target="_blank" rel="noopener noreferrer">
                  <FileText className="size-4" />
                  Invoice
                </a>
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Pay online now, or at the lab when you go for the tests.</p>
              <Button onClick={onPay} disabled={paying}>
                {paying ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
                {paying ? "Opening payment…" : `Pay ${formatCurrency(order.total)}`}
              </Button>
            </>
          )}
        </CardFooter>
      )}
    </Card>
  )
}

const MyDiagnosticTests = ({ sessionId, cancelled }: { sessionId?: string; cancelled?: boolean }) => {
  const router = useRouter()
  const [payingFor, setPayingFor] = useState<string | null>(null)
  const { data: response, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["my-diagnostic-tests"],
    queryFn: getMyDiagnosticTests,
  })
  const orders = response?.data ?? []

  useEffect(() => {
    if (cancelled) toast.info("Payment cancelled. You haven't been charged.")
  }, [cancelled])

  const payMutation = useMutation({ mutationFn: payForTestsAction })
  const pay = async (prescriptionId: string) => {
    setPayingFor(prescriptionId)
    const result = await payMutation.mutateAsync(prescriptionId)
    if (!result.success || !result.data.paymentUrl) {
      setPayingFor(null)
      toast.error(result.success ? "Couldn't open the payment page" : result.message)
      return
    }
    window.location.assign(result.data.paymentUrl)
  }

  const toPay = orders.filter((o) => o.status === "UNPAID").reduce((sum, o) => sum + o.total, 0)
  const paid = orders.filter((o) => o.status === "PAID").reduce((sum, o) => sum + (o.payment?.amount ?? o.total), 0)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Diagnostic Tests"
        description="Tests your doctors prescribed, what each costs, payment, and your reports."
        action={
          sessionId || cancelled ? (
            <Button variant="outline" size="sm" onClick={() => router.replace("/dashboard/diagnostics")}>Dismiss</Button>
          ) : undefined
        }
      />

      {sessionId && <PaymentConfirmation sessionId={sessionId} />}

      {error && <QueryError onRetry={() => void refetch()} retrying={isRefetching} />}
      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      )}

      {!isLoading && !error && orders.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <FlaskConical className="size-10 text-muted-foreground" />
            <div>
              <p className="font-medium">No tests prescribed yet</p>
              <p className="text-sm text-muted-foreground">When a doctor orders tests for you, they&apos;ll appear here with their prices.</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/my-prescriptions">View my prescriptions</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {orders.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className={cn("rounded-xl border p-4", toPay > 0 && "border-amber-300 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/20")}>
              <p className="text-sm text-muted-foreground">To pay</p>
              <p className="text-2xl font-bold tabular-nums">{formatCurrency(toPay)}</p>
            </div>
            <div className="rounded-xl border p-4">
              <p className="text-sm text-muted-foreground">Paid</p>
              <p className="text-2xl font-bold tabular-nums">{formatCurrency(paid)}</p>
            </div>
          </div>
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard
                key={order.prescriptionId}
                order={order}
                paying={payingFor === order.prescriptionId}
                onPay={() => void pay(order.prescriptionId)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default MyDiagnosticTests
