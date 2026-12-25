"use client"

import { LabReportLink, LabTestStatusBadge } from "@/components/shared/LabTestStatus"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatCurrency, formatDate } from "@/lib/format"
import {
  recordTestCashPaymentAction,
  refundTestPaymentAction,
  removeTestReportAction,
  resendTestInvoiceAction,
  setOrderedTestStatusAction,
  uploadTestReportAction,
} from "@/services/diagnostic.services"
import { type IDiagnosticOrder, type IOrderedTest } from "@/types/diagnostic.types"
import { useQueryClient } from "@tanstack/react-query"
import { Banknote, FileText, Loader2, Mail, RotateCcw, TestTube2, Trash2, Undo2, Upload } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"

const dr = (name: string) => (/^dr\.?\s/i.test(name) ? name : `Dr. ${name}`)

const REPORT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"]
const REPORT_MAX_BYTES = 10 * 1024 * 1024

type ActionResult = { success: true; data?: unknown } | { success: false; message: string }

export const PaymentBadge = ({ order }: { order: IDiagnosticOrder }) =>
  order.status === "PAID" ? (
    <Badge className="bg-emerald-600 text-white">Paid</Badge>
  ) : order.status === "UNPAID" ? (
    <Badge className="bg-amber-500 text-white">Unpaid</Badge>
  ) : order.status === "REFUNDED" ? (
    <Badge className="bg-violet-600 text-white">Refunded</Badge>
  ) : (
    <Badge variant="outline">At the lab</Badge>
  )

/** The lab can work on a test once it's paid (older tests without a price are paid at the lab). */
const canProcess = (order: IDiagnosticOrder, test: IOrderedTest) =>
  test.price === null ? order.status !== "REFUNDED" : order.status === "PAID"

const TestRow = ({ order, test, busy, run }: {
  order: IDiagnosticOrder
  test: IOrderedTest
  busy: string | null
  run: (key: string, action: () => Promise<ActionResult>, success: string) => Promise<void>
}) => {
  const fileInput = useRef<HTMLInputElement>(null)
  const working = busy?.startsWith(test.id)
  const allowed = canProcess(order, test)

  const onFile = async (file: File | undefined) => {
    if (fileInput.current) fileInput.current.value = ""
    if (!file) return
    if (!REPORT_TYPES.includes(file.type)) return void toast.error("The report must be a PDF, JPG, PNG or WebP file.")
    if (file.size > REPORT_MAX_BYTES) return void toast.error("The report must be 10 MB or smaller.")
    const formData = new FormData()
    formData.append("report", file)
    await run(`${test.id}:upload`, () => uploadTestReportAction(test.id, formData), "Report uploaded. The patient was notified.")
  }

  return (
    <li className="flex flex-wrap items-start justify-between gap-3 p-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{test.name}</p>
        <p className="text-xs text-muted-foreground">
          {test.price !== null ? formatCurrency(test.price) : "Paid at the lab"}
          {test.notes ? ` · ${test.notes}` : ""}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <LabTestStatusBadge status={test.status} />
          {test.sampleCollectedAt && <span className="text-xs text-muted-foreground">Sample {formatDate(test.sampleCollectedAt)}</span>}
          {test.hasReport && <LabReportLink testId={test.id} />}
        </div>
      </div>

      {allowed && (
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInput}
            type="file"
            accept={REPORT_TYPES.join(",")}
            className="hidden"
            aria-label={`Report file for ${test.name}`}
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          {working && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          {test.status === "ORDERED" && (
            <Button
              size="sm"
              variant="outline"
              disabled={!!busy}
              onClick={() => void run(`${test.id}:sample`, () => setOrderedTestStatusAction(test.id, "SAMPLE_COLLECTED"), "Marked as sample collected. The patient was notified.")}
            >
              <TestTube2 className="size-4" /> Sample collected
            </Button>
          )}
          {test.status === "SAMPLE_COLLECTED" && (
            <Button
              size="sm"
              variant="ghost"
              disabled={!!busy}
              title="Undo: the sample wasn't collected"
              onClick={() => void run(`${test.id}:undo`, () => setOrderedTestStatusAction(test.id, "ORDERED"), "Moved back to ordered.")}
            >
              <Undo2 className="size-4" />
              <span className="sr-only">Undo sample collected</span>
            </Button>
          )}
          <Button size="sm" variant={test.hasReport ? "outline" : "default"} disabled={!!busy} onClick={() => fileInput.current?.click()}>
            <Upload className="size-4" /> {test.hasReport ? "Replace report" : "Upload report"}
          </Button>
          {test.hasReport && (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={!!busy}
              title="Remove the report"
              onClick={() => void run(`${test.id}:remove`, () => removeTestReportAction(test.id), "Report removed.")}
            >
              <Trash2 className="size-4" />
              <span className="sr-only">Remove report</span>
            </Button>
          )}
        </div>
      )}
    </li>
  )
}

/** One prescription's tests: payment (cash, refund, invoice) and the lab's progress on each test. */
const OrderDetailsDialog = ({ order, onOpenChange }: { order: IDiagnosticOrder | null; onOpenChange: (open: boolean) => void }) => {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState<string | null>(null)
  const [mode, setMode] = useState<"cash" | "refund" | null>(null)
  const [note, setNote] = useState("")
  const [reason, setReason] = useState("")
  const [prevId, setPrevId] = useState<string | null>(null)

  // Fresh form for each order.
  const id = order?.prescriptionId ?? null
  if (id !== prevId) {
    setPrevId(id)
    setMode(null)
    setNote("")
    setReason("")
  }

  const run = async (key: string, action: () => Promise<ActionResult>, success: string) => {
    setBusy(key)
    try {
      const result = await action()
      if (!result.success) {
        toast.error(result.message)
        return
      }
      const emailed = (result.data as { emailed?: boolean } | undefined)?.emailed
      toast.success(emailed === false ? `${success} (the invoice email couldn't be sent)` : success)
      setMode(null)
      await queryClient.invalidateQueries({ queryKey: ["diagnostic-orders"] })
    } finally {
      setBusy(null)
    }
  }

  if (!order) return null
  const payment = order.payment
  const invoiceHref = `/api/test-invoices/${encodeURIComponent(order.prescriptionId)}`

  return (
    <Dialog open={!!order} onOpenChange={(open) => !busy && onOpenChange(open)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {order.patient?.name ?? "Patient"} <PaymentBadge order={order} />
          </DialogTitle>
          <DialogDescription>
            {order.patient?.email}
            {order.patient?.contactNumber ? ` · ${order.patient.contactNumber}` : ""} · prescribed by {dr(order.doctor.name)} on{" "}
            {formatDate(order.prescribedAt)}
          </DialogDescription>
        </DialogHeader>

        {/* Payment */}
        <section className="space-y-3 rounded-lg border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-xl font-bold tabular-nums">{formatCurrency(payment?.amount ?? order.total)}</p>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              {order.status === "PAID" && payment && (
                <p>
                  Paid {payment.paidAt ? formatDate(payment.paidAt) : ""} {payment.method === "CASH" ? "in cash" : "by card"}
                </p>
              )}
              {order.status === "REFUNDED" && payment && (
                <p>
                  Refunded {payment.refundedAt ? formatDate(payment.refundedAt) : ""}
                  {payment.refundReason ? ` · ${payment.refundReason}` : ""}
                </p>
              )}
              {order.status === "UNPAID" && <p>Not paid yet. The patient can pay online or here.</p>}
              {!payment && <p>Older tests without prices: paid at the lab.</p>}
            </div>
          </div>

          {mode === null && payment && (
            <div className="flex flex-wrap gap-2">
              {order.status === "UNPAID" && (
                <Button size="sm" onClick={() => setMode("cash")} disabled={!!busy}>
                  <Banknote className="size-4" /> Record cash payment
                </Button>
              )}
              {order.status !== "UNPAID" && (
                <Button asChild size="sm" variant="outline">
                  <a href={invoiceHref} target="_blank" rel="noopener noreferrer">
                    <FileText className="size-4" /> Invoice
                  </a>
                </Button>
              )}
              {order.status !== "UNPAID" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!!busy}
                  onClick={() => void run("resend", () => resendTestInvoiceAction(order.prescriptionId), "Invoice emailed to the patient.")}
                >
                  {busy === "resend" ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />} Email invoice
                </Button>
              )}
              {order.status === "PAID" && (
                <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => setMode("refund")} disabled={!!busy}>
                  <RotateCcw className="size-4" /> Refund
                </Button>
              )}
            </div>
          )}

          {mode === "cash" && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                void run("cash", () => recordTestCashPaymentAction(order.prescriptionId, note.trim() || undefined), "Cash payment recorded. The invoice was emailed.")
              }}
            >
              <Label htmlFor="cash-note">Note (optional)</Label>
              <Input id="cash-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. receipt number" />
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={!!busy}>
                  {busy === "cash" && <Loader2 className="size-4 animate-spin" />} Confirm {formatCurrency(payment?.amount ?? order.total)} received
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setMode(null)} disabled={!!busy}>Cancel</Button>
              </div>
            </form>
          )}

          {mode === "refund" && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (reason.trim().length < 3) return void toast.error("Give a reason for the refund")
                void run("refund", () => refundTestPaymentAction(order.prescriptionId, reason.trim()), "Payment refunded. The patient was emailed.")
              }}
            >
              <Label htmlFor="refund-reason">Reason</Label>
              <Textarea id="refund-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={2} placeholder="e.g. Tests cancelled by the doctor" />
              <p className="text-xs text-muted-foreground">
                {payment?.method === "CARD"
                  ? "The full amount goes back to the patient's card through Stripe."
                  : "Hand the cash back to the patient; this records the refund."}{" "}
                Tests that aren&apos;t finished can&apos;t be processed after a refund.
              </p>
              <div className="flex gap-2">
                <Button type="submit" size="sm" variant="destructive" disabled={!!busy}>
                  {busy === "refund" && <Loader2 className="size-4 animate-spin" />} Refund {formatCurrency(payment?.amount ?? order.total)}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setMode(null)} disabled={!!busy}>Cancel</Button>
              </div>
            </form>
          )}
        </section>

        {/* Lab progress */}
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Tests</h3>
          {order.status === "UNPAID" && (
            <p className="text-xs text-muted-foreground">Record the payment before collecting samples or uploading reports.</p>
          )}
          <ul className="divide-y rounded-lg border">
            {order.tests.map((test) => (
              <TestRow key={test.id} order={order} test={test} busy={busy} run={run} />
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">Reports: PDF, JPG, PNG or WebP, up to 10 MB. The patient is notified at each step.</p>
        </section>
      </DialogContent>
    </Dialog>
  )
}

export default OrderDetailsDialog
