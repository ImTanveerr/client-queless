"use client"

import { formatClinicDateTime } from "@/lib/clinicTime"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/format"
import { cn } from "@/lib/utils"
import { verifyCheckoutSessionAction, type IVerifiedPayment } from "@/services/appointment.services"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, CheckCircle2, Clock, FileDown, Loader2 } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef } from "react"

// Card payments are normally confirmed instantly; poll briefly in case Stripe is still settling.
const POLL_INTERVAL_MS = 3000
const MAX_ATTEMPTS = 10

type Phase = "checking" | "paid" | "pending" | "error"

const PaymentResult = ({ sessionId }: { sessionId: string }) => {
  const queryClient = useQueryClient()
  const attemptsRef = useRef(0)

  const { data, error, isFetching, failureCount } = useQuery({
    queryKey: ["payment-verification", sessionId],
    queryFn: async (): Promise<IVerifiedPayment & { attempt: number }> => {
      const result = await verifyCheckoutSessionAction(sessionId)
      if (!result.success) throw new Error(result.message)
      attemptsRef.current += 1
      return { ...result.data, attempt: attemptsRef.current }
    },
    retry: 2,
    refetchInterval: (query) => {
      const verified = query.state.data
      if (!verified || verified.paymentStatus === "PAID") return false
      return verified.attempt < MAX_ATTEMPTS ? POLL_INTERVAL_MS : false
    },
  })

  const phase: Phase = data?.paymentStatus === "PAID"
    ? "paid"
    : error && !data
      ? "error"
      : data && data.attempt >= MAX_ATTEMPTS
        ? "pending"
        : "checking"

  // Once paid, make sure the appointments list and dashboard show the new status.
  useEffect(() => {
    if (phase === "paid") {
      void queryClient.invalidateQueries({ queryKey: ["appointments"] })
      void queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] })
    }
  }, [phase, queryClient])

  const content: Record<Phase, { icon: React.ReactNode; title: string; description: string; tone: string }> = {
    checking: {
      icon: <Loader2 className="h-8 w-8 animate-spin" />,
      title: "Confirming your payment…",
      description: "This usually takes a few seconds. Please don't close this page.",
      tone: "bg-primary/10 text-primary",
    },
    paid: {
      icon: <CheckCircle2 className="h-8 w-8" />,
      title: "Payment successful",
      description: "Your appointment is confirmed. Your token, receipt and invoice are on their way to your email.",
      tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    },
    pending: {
      icon: <Clock className="h-8 w-8" />,
      title: "Payment is still processing",
      description: "Stripe hasn't confirmed this payment yet. It will update automatically — check My Appointments in a few minutes. You won't be charged twice.",
      tone: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    },
    error: {
      icon: <AlertCircle className="h-8 w-8" />,
      title: "We couldn't confirm this payment",
      description: `${(error as Error | null)?.message ?? "Something went wrong."} If you were charged, it will still be applied to your appointment — check My Appointments shortly.`,
      tone: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    },
  }

  const { icon, title, description, tone } = content[phase]

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <Card className="w-full max-w-lg text-center shadow-lg">
        <CardHeader className="items-center space-y-4">
          <span className={cn("mx-auto flex h-16 w-16 items-center justify-center rounded-full", tone)} aria-hidden="true">
            {icon}
          </span>
          <div className="space-y-1.5" aria-live="polite">
            <CardTitle className="text-2xl">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </CardHeader>

        {data && (
          <CardContent className="space-y-4">
            {data.tokenNumber && (
              <div className="mx-auto w-fit rounded-2xl border-2 border-dashed border-primary/40 px-8 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Your serial</p>
                <p className="text-4xl font-bold text-primary tabular-nums">#{data.tokenNumber}</p>
                <p className="font-mono text-xs text-muted-foreground">{data.tokenCode}</p>
              </div>
            )}
            <dl className="grid gap-3 rounded-xl border bg-muted/30 p-4 text-left text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Doctor</dt>
                <dd className="font-medium">{data.doctor.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Expected at</dt>
                <dd className="font-medium">{formatClinicDateTime(data.expectedTime)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Amount</dt>
                <dd className="font-medium">{formatCurrency(data.payment?.amount)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Status</dt>
                <dd className={cn("font-medium", data.paymentStatus === "PAID" ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>
                  {data.paymentStatus === "PAID" ? "Paid" : "Awaiting confirmation"}
                </dd>
              </div>
            </dl>
          </CardContent>
        )}

        <CardFooter className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          {data?.paymentStatus === "PAID" && (
            <Button asChild variant="outline">
              <a href={`/api/invoices/${data.id}`} target="_blank" rel="noopener noreferrer">
                <FileDown className="h-4 w-4" />
                View invoice
              </a>
            </Button>
          )}
          <Button asChild disabled={phase === "checking"}>
            <Link href="/dashboard/my-appointments">Go to my appointments</Link>
          </Button>
        </CardFooter>

        {phase === "checking" && (isFetching || failureCount > 0) && (
          <p className="pb-4 text-xs text-muted-foreground">Checking with Stripe…</p>
        )}
      </Card>
    </div>
  )
}

export default PaymentResult
