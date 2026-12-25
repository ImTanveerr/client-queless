"use client"

import {
  bookAppointmentAction,
  bookAppointmentWithPayLaterAction,
} from "@/app/_actions/appointment.actions"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatClinicTime, formatClockRange, formatDateKey } from "@/lib/clinicTime"
import { formatCurrency } from "@/lib/format"
import { type IDoctorSession } from "@/types/availability.types"
import { useMutation } from "@tanstack/react-query"
import { AlertCircle, CalendarDays, Clock, CreditCard, Mail, MapPin, Ticket, Wallet } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

interface AppointmentBookingConfirmationProps {
  doctorId: string
  date: string
  startTime: string
  doctorName: string
  doctorDesignation?: string
  doctorProfilePhoto?: string
  doctorWorkingPlace?: string
  appointmentFee?: number
  /** The matching upcoming session; undefined if it no longer exists or is in the past. */
  session?: IDoctorSession
}


const getInitials = (name: string) => {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "DR"
}

const AppointmentBookingConfirmation = ({
  doctorId,
  date,
  startTime,
  doctorName,
  doctorDesignation,
  doctorProfilePhoto,
  doctorWorkingPlace,
  appointmentFee,
  session,
}: AppointmentBookingConfirmationProps) => {
  const router = useRouter()

  const payNowMutation = useMutation({
    mutationFn: bookAppointmentAction,
  })

  const payLaterMutation = useMutation({
    mutationFn: bookAppointmentWithPayLaterAction,
  })

  const handlePayNow = async () => {
    const result = await payNowMutation.mutateAsync({ doctorId, date, startTime })

    if (!result.success) {
      toast.error(result.message || "Failed to book appointment")
      return
    }

    if (!result.data.paymentUrl) {
      toast.error("Payment link is unavailable right now")
      return
    }

    window.location.assign(result.data.paymentUrl)
  }

  const handlePayLater = async () => {
    const result = await payLaterMutation.mutateAsync({ doctorId, date, startTime })

    if (!result.success) {
      toast.error(result.message || "Failed to book appointment")
      return
    }

    router.push("/dashboard/my-appointments?status=pay_later_booked")
    router.refresh()
  }

  if (!session || !session.nextSerial) {
    return (
      <Card className="mx-auto max-w-3xl">
        <CardHeader>
          <CardTitle>{session ? "This session is fully booked" : "This session is no longer available"}</CardTitle>
          <CardDescription>
            {session
              ? "Every serial in this session has been taken."
              : "The doctor may have changed their weekly schedule, or the session has already ended."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Choose another session</AlertTitle>
            <AlertDescription>
              Go back to the doctor details page and pick a different session.
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter className="gap-3">
          <Button asChild variant="outline">
            <Link href="/consultation">Back to Consultation</Link>
          </Button>
          <Button asChild>
            <Link href={`/consultation/doctor/${doctorId}`}>Open Doctor Details</Link>
          </Button>
        </CardFooter>
      </Card>
    )
  }

  const busy = payNowMutation.isPending || payLaterMutation.isPending

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-4">
        <ol className="flex flex-wrap items-center gap-2 text-xs font-medium" aria-label="Booking progress">
          {[
            { label: "Choose session", state: "done" },
            { label: "Confirm & pay", state: "current" },
            { label: "Get your serial", state: "todo" },
          ].map((step, index, all) => (
            <li key={step.label} className="flex items-center gap-2">
              <span
                className={
                  step.state === "done"
                    ? "rounded-full bg-emerald-100 px-3 py-1 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    : step.state === "current"
                      ? "rounded-full bg-primary px-3 py-1 text-primary-foreground"
                      : "rounded-full bg-muted px-3 py-1 text-muted-foreground"
                }
                aria-current={step.state === "current" ? "step" : undefined}
              >
                {step.state === "done" ? "✓ " : `${index + 1}. `}
                {step.label}
              </span>
              {index < all.length - 1 && <span className="h-px w-6 bg-border" aria-hidden="true" />}
            </li>
          ))}
        </ol>
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Confirm your appointment</h1>
          <p className="mt-1 text-sm text-muted-foreground">Check the details, then choose how you&apos;d like to pay.</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="size-16 rounded-2xl">
                  <AvatarImage src={doctorProfilePhoto} alt="" className="object-cover" />
                  <AvatarFallback className="rounded-2xl bg-primary/10 text-lg font-semibold text-primary">{getInitials(doctorName)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">{doctorName}</p>
                  <p className="truncate text-sm text-muted-foreground">{doctorDesignation || "Doctor"}</p>
                  <p className="truncate text-sm text-muted-foreground">{doctorWorkingPlace}</p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-primary/5 p-4 ring-1 ring-primary/15">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-primary"><CalendarDays className="size-3.5" /> Date</p>
                  <p className="mt-1 text-lg font-semibold">{formatDateKey(session.date, { weekday: "long", day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <div className="rounded-2xl bg-primary/5 p-4 ring-1 ring-primary/15">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-primary"><Clock className="size-3.5" /> Doctor&apos;s session</p>
                  <p className="mt-1 text-lg font-semibold">{formatClockRange(session.startTime, session.endTime)}</p>
                </div>
                <div className="rounded-2xl bg-primary/5 p-4 ring-1 ring-primary/15">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-primary"><Ticket className="size-3.5" /> Your serial (expected)</p>
                  <p className="mt-1 text-lg font-semibold">
                    #{session.nextSerial} <span className="text-muted-foreground">· {formatClinicTime(session.nextExpectedTime)}</span>
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {session.available} of {session.capacity} serials left, {session.slotDurationMinutes} minutes each. Your serial is confirmed when you book;
                if someone books first you get the next free one.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">What happens next</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-4">
                {[
                  { icon: Ticket, title: "You get a serial number", text: "Serials go in booking order; each one has its own expected time in the session." },
                  { icon: Mail, title: "We email it to you", text: "Pay later: right away. Pay now: as soon as payment is confirmed." },
                  { icon: MapPin, title: "Arrive at your time — no waiting room", text: "Come to the clinic a few minutes before your expected time; the doctor sees patients in serial order." },
                ].map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" /></span>
                    <div>
                      <p className="text-sm font-medium">{title}</p>
                      <p className="text-sm text-muted-foreground">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle className="text-base">Payment</CardTitle>
            <CardDescription>Secure checkout by Stripe.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline justify-between rounded-2xl bg-muted/50 p-4">
              <span className="text-sm text-muted-foreground">Consultation fee</span>
              <span className="text-2xl font-bold">{formatCurrency(appointmentFee)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Unpaid bookings keep their serial until the expected time; they&apos;re cancelled automatically if still unpaid by then.
            </p>
          </CardContent>
          <CardFooter className="flex-col gap-2">
            <Button type="button" size="lg" className="w-full" onClick={() => void handlePayNow()} disabled={busy}>
              <CreditCard className="size-4" />
              {payNowMutation.isPending ? "Opening checkout..." : "Confirm & pay now"}
            </Button>
            <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => void handlePayLater()} disabled={busy}>
              <Wallet className="size-4" />
              {payLaterMutation.isPending ? "Booking..." : "Book now, pay later"}
            </Button>
            <Button asChild variant="ghost" size="sm" className="w-full text-muted-foreground">
              <Link href={`/consultation/doctor/${doctorId}`}>Choose a different time</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

export default AppointmentBookingConfirmation