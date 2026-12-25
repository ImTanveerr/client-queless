"use client"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatCurrency } from "@/lib/format"
import { refundPaymentAction } from "@/services/payment.services"
import { type IAdminPayment } from "@/types/payment.types"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { PAYMENT_QUERY_KEYS } from "./paymentLabels"

interface RefundPaymentDialogProps {
  payment: IAdminPayment | null
  onOpenChange: (open: boolean) => void
}

const RefundForm = ({ payment, onDone }: { payment: IAdminPayment; onDone: () => void }) => {
  const queryClient = useQueryClient()
  const appointmentActive = ["SCHEDULED", "INPROGRESS"].includes(payment.appointment.status)
  const visitHappened = payment.appointment.status === "COMPLETED"
  const [reason, setReason] = useState("")
  const [cancelAppointment, setCancelAppointment] = useState(appointmentActive)
  const isCard = payment.method !== "CASH"

  const { mutateAsync, isPending } = useMutation({
    mutationFn: () =>
      refundPaymentAction(payment.id, {
        reason: reason.trim() || undefined,
        cancelAppointment: appointmentActive && cancelAppointment,
      }),
  })

  const reasonMissing = visitHappened && !reason.trim()

  const submit = async () => {
    const result = await mutateAsync()
    if (!result.success) {
      toast.error(result.message)
      return
    }
    toast.success(result.message)
    await Promise.all(PAYMENT_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
    onDone()
  }

  return (
    <>
      <div className="space-y-4">
        <p className="text-sm">
          Refund <strong>{formatCurrency(payment.amount)}</strong> to <strong>{payment.appointment.patient.name}</strong>.{" "}
          {isCard
            ? "Stripe returns the full amount to the card they paid with; this can't be undone."
            : "They paid in cash, so hand the money back at the counter. This only records the refund."}
        </p>

        <div className="space-y-2">
          <Label htmlFor="refund-reason">Reason {visitHappened ? "(required: the visit already happened)" : "(optional)"}</Label>
          <Textarea
            id="refund-reason"
            value={reason}
            maxLength={300}
            placeholder="e.g. Doctor unavailable, patient cancelled in time"
            onChange={(event) => setReason(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">The patient sees this in the refund email.</p>
        </div>

        {appointmentActive && (
          <label className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={cancelAppointment}
              onCheckedChange={(checked) => setCancelAppointment(checked === true)}
              className="mt-0.5"
            />
            <span>
              Also cancel the appointment
              <span className="block text-xs text-muted-foreground">
                Frees the serial and emails the patient. Leave unticked to keep the visit booked (it will show as refunded).
              </span>
            </span>
          </label>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={isPending}>Back</Button>
        <Button variant="destructive" onClick={() => void submit()} disabled={isPending || reasonMissing}>
          {isPending ? "Refunding..." : `Refund ${formatCurrency(payment.amount)}`}
        </Button>
      </DialogFooter>
    </>
  )
}

/** Full refund: through Stripe for card payments, recorded only for cash. */
const RefundPaymentDialog = ({ payment, onOpenChange }: RefundPaymentDialogProps) => (
  <Dialog open={!!payment} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Refund payment</DialogTitle>
        <DialogDescription>Full refunds only. The patient is emailed when it&apos;s done.</DialogDescription>
      </DialogHeader>
      {payment && <RefundForm key={payment.id} payment={payment} onDone={() => onOpenChange(false)} />}
    </DialogContent>
  </Dialog>
)

export default RefundPaymentDialog
