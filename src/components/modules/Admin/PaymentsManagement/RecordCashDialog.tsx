"use client"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatCurrency } from "@/lib/format"
import { recordCashPaymentAction } from "@/services/payment.services"
import { type IAdminPayment } from "@/types/payment.types"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { PAYMENT_QUERY_KEYS } from "./paymentLabels"

const CashForm = ({ payment, onDone }: { payment: IAdminPayment; onDone: () => void }) => {
  const queryClient = useQueryClient()
  const [note, setNote] = useState("")
  const { mutateAsync, isPending } = useMutation({
    mutationFn: () => recordCashPaymentAction(payment.id, note.trim() || undefined),
  })

  const submit = async () => {
    const result = await mutateAsync()
    // A card payment found during the check is recorded too, so refresh either way.
    await Promise.all(PAYMENT_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
    if (!result.success) {
      toast.error(result.message, { duration: 8000 })
      return
    }
    toast.success(result.message)
    onDone()
  }

  return (
    <>
      <div className="space-y-4">
        <p className="text-sm">
          Record that <strong>{payment.appointment.patient.name}</strong> paid <strong>{formatCurrency(payment.amount)}</strong> in
          cash. Their online payment link is closed and the invoice is emailed to them.
        </p>
        <div className="space-y-2">
          <Label htmlFor="cash-note">Note (optional, for staff)</Label>
          <Textarea
            id="cash-note"
            value={note}
            maxLength={300}
            placeholder="e.g. Receipt #1042, received at front desk"
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={isPending}>Back</Button>
        <Button onClick={() => void submit()} disabled={isPending}>
          {isPending ? "Recording..." : "Record cash payment"}
        </Button>
      </DialogFooter>
    </>
  )
}

/** Marks an unpaid appointment as paid at the counter. */
const RecordCashDialog = ({ payment, onOpenChange }: { payment: IAdminPayment | null; onOpenChange: (open: boolean) => void }) => (
  <Dialog open={!!payment} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Record cash payment</DialogTitle>
        <DialogDescription>Use this when the patient pays at the clinic.</DialogDescription>
      </DialogHeader>
      {payment && <CashForm key={payment.id} payment={payment} onDone={() => onOpenChange(false)} />}
    </DialogContent>
  </Dialog>
)

export default RecordCashDialog
