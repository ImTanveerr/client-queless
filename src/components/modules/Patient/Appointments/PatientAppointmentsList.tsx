"use client"

import { initiateAppointmentPaymentAction } from "@/app/_actions/appointment.actions"
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/shared/cell/AppointmentStatusBadge"
import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import MyQueuePosition from "@/components/modules/Queue/MyQueuePosition"
import { clinicDateKey, formatClinicDate, formatClinicDateTime, formatClinicTime } from "@/lib/clinicTime"
import { formatCurrency } from "@/lib/format"
import { cn } from "@/lib/utils"
import { changeAppointmentStatusAction } from "@/services/appointment.services"
import { type IAppointment } from "@/types/appointment.types"
import { useMutation } from "@tanstack/react-query"
import { AlertCircle, CalendarClock, CreditCard, FileDown, Ticket, XCircle } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useNow } from "@/hooks/useNow"
import { useMemo, useState } from "react"
import { toast } from "sonner"

interface PatientAppointmentsListProps {
  appointments: IAppointment[]
  feedbackType?: "success" | "error"
  feedbackMessage?: string
}

const startOf = (appointment: IAppointment) =>
  new Date(appointment.expectedTime ?? appointment.createdAt ?? 0).getTime()

const AppointmentCard = ({
  appointment,
  isUpcoming,
  onPay,
  onCancel,
  isPaying,
}: {
  appointment: IAppointment
  isUpcoming: boolean
  onPay: (id: string) => void
  onCancel: (appointment: IAppointment) => void
  isPaying: boolean
}) => {
  const isActive = appointment.status !== "CANCELED" && appointment.status !== "COMPLETED"
  const canPay = isUpcoming && isActive && appointment.paymentStatus === "UNPAID"
  const canCancel = isUpcoming && appointment.status === "SCHEDULED"
  const fee = appointment.payment?.amount ?? appointment.doctor?.appointmentFee
  const now = useNow()
  const doctorId = appointment.doctorId || appointment.doctor?.id
  // Live position only for today's visits that haven't finished (now is 0 until hydrated).
  const showLiveQueue =
    Boolean(now && doctorId && appointment.tokenNumber && appointment.sessionStart) &&
    (appointment.status === "SCHEDULED" || appointment.status === "INPROGRESS") &&
    clinicDateKey(appointment.sessionStart) === clinicDateKey(new Date(now))

  return (
    <Card className={cn("gap-4", !isActive && "opacity-75")}>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate">{appointment.doctor?.name || "Doctor appointment"}</CardTitle>
            <CardDescription>{appointment.doctor?.designation || "Consultation"}</CardDescription>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <AppointmentStatusBadge status={appointment.status} />
              <PaymentStatusBadge status={appointment.paymentStatus} />
            </div>
          </div>

          {appointment.tokenNumber ? (
            <div className="shrink-0 rounded-xl border-2 border-dashed border-primary/40 px-3 py-2 text-center">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Serial</p>
              <p className="text-2xl font-bold leading-none text-primary tabular-nums">#{appointment.tokenNumber}</p>
            </div>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="grid gap-3 sm:grid-cols-2">
        {showLiveQueue && (
          <div className="sm:col-span-2">
            <MyQueuePosition doctorId={doctorId!} serial={appointment.tokenNumber!} sessionStart={appointment.sessionStart!} />
          </div>
        )}
        <div className="rounded-xl border bg-muted/30 p-3 text-sm">
          <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarClock className="size-3.5" /> Expected at
          </p>
          <p className="font-medium">{formatClinicDate(appointment.expectedTime)} · {formatClinicTime(appointment.expectedTime)}</p>
          <p className="text-muted-foreground">
            Session {formatClinicTime(appointment.sessionStart)} – {formatClinicTime(appointment.sessionEnd)}
          </p>
        </div>

        <div className="rounded-xl border bg-muted/30 p-3 text-sm">
          <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Ticket className="size-3.5" /> Token code
          </p>
          <p className="font-mono font-medium">{appointment.tokenCode || "—"}</p>
          <p className="text-muted-foreground">Fee {formatCurrency(fee)}</p>
        </div>
      </CardContent>

      <CardFooter className="flex-wrap justify-end gap-2">
        <Button asChild variant="ghost" size="sm" className="mr-auto">
          <Link href={`/consultation/doctor/${appointment.doctorId || appointment.doctor?.id || ""}`}>View doctor</Link>
        </Button>

        {appointment.paymentStatus === "PAID" && appointment.payment && (
          <Button asChild variant="outline" size="sm">
            <a href={`/api/invoices/${appointment.id}`} target="_blank" rel="noopener noreferrer">
              <FileDown className="size-4" /> View invoice
            </a>
          </Button>
        )}

        {canCancel && (
          <Button variant="outline" size="sm" onClick={() => onCancel(appointment)} className="text-destructive hover:text-destructive">
            <XCircle className="size-4" /> Cancel
          </Button>
        )}

        {canPay && (
          <Button size="sm" onClick={() => onPay(appointment.id)} disabled={isPaying}>
            <CreditCard className="size-4" />
            {isPaying ? "Redirecting..." : "Pay now"}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}

const PatientAppointmentsList = ({ appointments, feedbackType, feedbackMessage }: PatientAppointmentsListProps) => {
  const router = useRouter()
  const now = useNow()
  const [cancelling, setCancelling] = useState<IAppointment | null>(null)

  const initiatePaymentMutation = useMutation({ mutationFn: initiateAppointmentPaymentAction })

  const { upcoming, past } = useMemo(() => {
    // Before hydration (now = 0) everything counts as upcoming; it settles on the client.
    const isUpcoming = (a: IAppointment) =>
      a.status !== "CANCELED" && a.status !== "COMPLETED" && (now === 0 || startOf(a) >= now - 60 * 60 * 1000)
    return {
      upcoming: appointments.filter(isUpcoming).sort((a, b) => startOf(a) - startOf(b)),
      past: appointments.filter((a) => !isUpcoming(a)).sort((a, b) => startOf(b) - startOf(a)),
    }
  }, [appointments, now])

  const unpaidUpcoming = upcoming.filter((a) => a.paymentStatus === "UNPAID").length

  const handlePayNow = async (appointmentId: string) => {
    const result = await initiatePaymentMutation.mutateAsync(appointmentId)
    if (!result.success) {
      toast.error(result.message || "Failed to start payment")
      return
    }
    if (!result.data.paymentUrl) {
      toast.error("Payment link is unavailable right now")
      return
    }
    window.location.assign(result.data.paymentUrl)
  }

  const renderList = (list: IAppointment[], isUpcoming: boolean) => (
    <div className="grid gap-4 lg:grid-cols-2">
      {list.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          isUpcoming={isUpcoming}
          onPay={(id) => void handlePayNow(id)}
          onCancel={setCancelling}
          isPaying={initiatePaymentMutation.isPending}
        />
      ))}
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">My Appointments</h1>
          <p className="text-sm text-muted-foreground">Your visit tokens, times and payments. Show your token when you&apos;re called.</p>
        </div>
        <Button asChild>
          <Link href="/consultation">Book an appointment</Link>
        </Button>
      </div>

      {feedbackType && feedbackMessage && (
        <Alert variant={feedbackType === "error" ? "destructive" : "default"}>
          <AlertCircle className="size-4" />
          <AlertTitle>{feedbackType === "error" ? "Payment update" : "Appointment update"}</AlertTitle>
          <AlertDescription>{feedbackMessage}</AlertDescription>
        </Alert>
      )}

      {unpaidUpcoming > 0 && (
        <Alert>
          <CreditCard className="size-4" />
          <AlertTitle>{unpaidUpcoming === 1 ? "1 appointment needs payment" : `${unpaidUpcoming} appointments need payment`}</AlertTitle>
          <AlertDescription>Pay before the appointment time — unpaid appointments are cancelled automatically once their time has passed.</AlertDescription>
        </Alert>
      )}

      {appointments.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No appointments yet</CardTitle>
            <CardDescription>Choose a doctor and pick an available time slot to get your token.</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button asChild>
              <Link href="/consultation">Browse doctors</Link>
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="flex items-center gap-2 text-lg font-semibold">
              Upcoming <Badge variant="secondary">{upcoming.length}</Badge>
            </h2>
            {upcoming.length ? renderList(upcoming, true) : (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No upcoming appointments.</p>
            )}
          </section>

          {past.length > 0 && (
            <section className="space-y-3" aria-labelledby="past-heading">
              <h2 id="past-heading" className="flex items-center gap-2 text-lg font-semibold">
                Past &amp; cancelled <Badge variant="secondary">{past.length}</Badge>
              </h2>
              {renderList(past, false)}
            </section>
          )}
        </>
      )}

      <ConfirmActionDialog
        open={!!cancelling}
        onOpenChange={(open) => !open && setCancelling(null)}
        title="Cancel appointment"
        description={
          <>
            Cancel your appointment with <strong>{cancelling?.doctor?.name ?? "the doctor"}</strong> on{" "}
            {formatClinicDateTime(cancelling?.expectedTime)}
            {cancelling?.tokenNumber ? <> (serial #{cancelling.tokenNumber})</> : null}? Your serial will be given to the next patient who books.
            {cancelling?.paymentStatus === "PAID" && " You've already paid — contact the clinic about a refund."}
          </>
        }
        confirmLabel="Cancel appointment"
        pendingLabel="Cancelling..."
        destructive
        action={() => changeAppointmentStatusAction(cancelling!.id, "CANCELED")}
        invalidateKeys={[["appointments"], ["dashboard-stats"]]}
        successMessage="Appointment cancelled"
        onSuccess={() => router.refresh()}
      />
    </div>
  )
}

export default PatientAppointmentsList
