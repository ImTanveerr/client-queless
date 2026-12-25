"use client"

import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/shared/cell/AppointmentStatusBadge"
import UserInfoCell from "@/components/shared/cell/UserInfoCell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { formatClinicDateTime } from "@/lib/clinicTime"
import { formatCurrency, formatDateTime } from "@/lib/format"
import { getPaymentByIdAction, resendInvoiceAction, syncPaymentAction } from "@/services/payment.services"
import { type IAdminPayment } from "@/types/payment.types"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, AlertTriangle, Banknote, FileText, Mail, RefreshCw, Undo2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { PAYMENT_METHOD_LABEL, PAYMENT_QUERY_KEYS } from "./paymentLabels"

interface PaymentDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  paymentId?: string
  onRefund: (payment: IAdminPayment) => void
  onRecordCash: (payment: IAdminPayment) => void
}

const Field = ({ label, value, mono }: { label: string; value?: React.ReactNode; mono?: boolean }) => (
  <div className="min-w-0">
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className={`break-all text-sm font-medium ${mono ? "font-mono text-xs" : ""}`}>{value || "—"}</dd>
  </div>
)

/** One payment in full, with the actions an admin can take on it. */
const PaymentDetailsDialog = ({ open, onOpenChange, paymentId, onRefund, onRecordCash }: PaymentDetailsDialogProps) => {
  const queryClient = useQueryClient()
  const [confirmResend, setConfirmResend] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["payment", paymentId],
    queryFn: () => getPaymentByIdAction(paymentId!),
    enabled: open && !!paymentId,
    staleTime: 1000 * 15,
  })
  const payment = data?.success ? data.data : null

  const sync = useMutation({ mutationFn: () => syncPaymentAction(paymentId!) })
  const handleSync = async () => {
    const result = await sync.mutateAsync()
    if (!result.success) {
      toast.error(result.message)
      return
    }
    toast.info(result.message, { duration: 7000 })
    await Promise.all(PAYMENT_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  }

  const appointment = payment?.appointment
  const canSync = Boolean(payment?.stripe?.checkoutSessionId) && payment?.method !== "CASH" && payment?.status !== "REFUNDED"
  const canRecordCash = payment?.status === "UNPAID" && appointment?.status !== "CANCELED"

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
          <DialogHeader className="shrink-0 border-b px-6 py-5 pr-14">
            <DialogTitle>Payment details</DialogTitle>
            <DialogDescription>Who paid, for which visit, how, and what Stripe recorded.</DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="space-y-5 px-6 py-5">
              {isLoading && (
                <div className="space-y-3">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-40 w-full" />
                </div>
              )}

              {data && !data.success && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{data.message}</AlertDescription>
                </Alert>
              )}

              {payment && appointment && (
                <>
                  {payment.needsRefund && (
                    <Alert variant="destructive">
                      <AlertTriangle className="size-4" />
                      <AlertTitle>Refund owed</AlertTitle>
                      <AlertDescription>
                        The patient paid, but the appointment was cancelled. Refund the payment or rebook them.
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">
                    <div>
                      <p className="text-3xl font-bold tabular-nums">{formatCurrency(payment.amount)}</p>
                      <p className="text-sm text-muted-foreground">
                        {payment.method ? PAYMENT_METHOD_LABEL[payment.method] : "Not paid yet"}
                        {payment.paidAt && ` · paid ${formatDateTime(payment.paidAt)}`}
                      </p>
                    </div>
                    <PaymentStatusBadge status={payment.status} />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {payment.status === "PAID" && (
                      <>
                        <Button size="sm" variant="destructive" onClick={() => onRefund(payment)}>
                          <Undo2 className="size-4" /> Refund
                        </Button>
                        <Button size="sm" variant="outline" asChild>
                          <a href={`/api/invoices/${appointment.id}`} target="_blank" rel="noopener noreferrer">
                            <FileText className="size-4" /> View invoice
                          </a>
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setConfirmResend(true)}>
                          <Mail className="size-4" /> Email invoice again
                        </Button>
                      </>
                    )}
                    {canRecordCash && (
                      <Button size="sm" onClick={() => onRecordCash(payment)}>
                        <Banknote className="size-4" /> Record cash payment
                      </Button>
                    )}
                    {canSync && (
                      <Button size="sm" variant="outline" onClick={() => void handleSync()} disabled={sync.isPending}>
                        <RefreshCw className={`size-4 ${sync.isPending ? "animate-spin" : ""}`} />
                        {sync.isPending ? "Checking..." : "Check with Stripe"}
                      </Button>
                    )}
                  </div>

                  <section className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 rounded-lg border p-4">
                      <h3 className="text-sm font-semibold">Patient</h3>
                      <UserInfoCell name={appointment.patient.name} email={appointment.patient.email} profilePhoto={appointment.patient.profilePhoto ?? undefined} />
                      <dl><Field label="Contact" value={appointment.patient.contactNumber} /></dl>
                    </div>
                    <div className="space-y-2 rounded-lg border p-4">
                      <h3 className="text-sm font-semibold">Doctor</h3>
                      <UserInfoCell name={appointment.doctor.name} email={appointment.doctor.email} profilePhoto={appointment.doctor.profilePhoto ?? undefined} />
                      <dl><Field label="Current fee" value={formatCurrency(appointment.doctor.appointmentFee)} /></dl>
                    </div>
                  </section>

                  <section className="rounded-lg border p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">Appointment</h3>
                      <AppointmentStatusBadge status={appointment.status} />
                    </div>
                    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <Field label="Expected time" value={formatClinicDateTime(appointment.expectedTime)} />
                      <Field label="Token" value={appointment.tokenCode} />
                      <Field label="Booked" value={formatDateTime(appointment.createdAt)} />
                    </dl>
                  </section>

                  <section className="rounded-lg border p-4">
                    <h3 className="mb-3 text-sm font-semibold">Transaction</h3>
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Transaction id" value={payment.transactionId} mono />
                      <Field label="Payment id" value={payment.id} mono />
                      <Field label="Stripe checkout" value={payment.stripe?.checkoutSessionId} mono />
                      <Field label="Stripe payment" value={payment.stripe?.paymentIntentId} mono />
                      {payment.stripe?.customerEmail && <Field label="Paid by (Stripe email)" value={payment.stripe.customerEmail} />}
                      {payment.stripe?.recordedBy && <Field label="Recorded by" value={payment.stripe.recordedBy} />}
                      {payment.stripe?.note && <Field label="Staff note" value={payment.stripe.note} />}
                      <Field label="Created" value={formatDateTime(payment.createdAt)} />
                    </dl>
                  </section>

                  {payment.status === "REFUNDED" && (
                    <section className="rounded-lg border p-4">
                      <div className="mb-3 flex items-center gap-2">
                        <h3 className="text-sm font-semibold">Refund</h3>
                        <Badge variant="outline">{payment.stripeRefundId ? "Through Stripe" : payment.method === "CASH" ? "Cash" : "Recorded"}</Badge>
                      </div>
                      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field label="Refunded" value={formatDateTime(payment.refundedAt)} />
                        <Field label="Stripe refund" value={payment.stripeRefundId} mono />
                        <div className="sm:col-span-2"><Field label="Reason" value={payment.refundReason} /></div>
                      </dl>
                    </section>
                  )}
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={confirmResend}
        onOpenChange={setConfirmResend}
        title="Email invoice again"
        description={<>Send the invoice PDF to <strong>{appointment?.patient.email}</strong> again?</>}
        confirmLabel="Send"
        pendingLabel="Sending..."
        action={() => resendInvoiceAction(paymentId!)}
      />
    </>
  )
}

export default PaymentDetailsDialog
