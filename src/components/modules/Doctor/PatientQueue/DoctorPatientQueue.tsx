"use client"

import PrescriptionFormDialog from "@/components/modules/Appointments/PrescriptionFormDialog"
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/shared/cell/AppointmentStatusBadge"
import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useNow } from "@/hooks/useNow"
import { clinicDateKey, formatClinicTime } from "@/lib/clinicTime"
import { cn } from "@/lib/utils"
import { changeAppointmentStatusAction, getMyAppointments } from "@/services/appointment.services"
import { getMyPrescriptions } from "@/services/medical.services"
import { type IAppointment } from "@/types/appointment.types"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { addDays, format, parseISO } from "date-fns"
import { CheckCircle2, ChevronLeft, ChevronRight, FilePlus2, Loader2, Mail, MonitorPlay, Phone, Play, XCircle } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { toast } from "sonner"

const DAY_KEY = "yyyy-MM-dd"

/** Visit day of an appointment (tokenDate is the clinic-local visit day). */
const dayKeyOf = (a: IAppointment) => (a.tokenDate ? a.tokenDate.slice(0, 10) : clinicDateKey(a.sessionStart))

const ms = (value?: string) => new Date(value ?? 0).getTime()

/** Serial in the session; a cancelled visit gives its serial back, but the token code keeps it. */
const serialOf = (a: IAppointment) => a.tokenNumber ?? (Number(a.tokenCode?.split("-").pop()) || null)

const sessionLabel = (a: IAppointment) => `${formatClinicTime(a.sessionStart)} – ${formatClinicTime(a.sessionEnd)}`

const initials = (name?: string) =>
  (name ?? "P").split(" ").map((p) => p.charAt(0).toUpperCase()).join("").slice(0, 2)

const DoctorPatientQueue = () => {
  const queryClient = useQueryClient()
  const now = useNow()
  const [pickedDay, setPickedDay] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<IAppointment | null>(null)
  const [prescribing, setPrescribing] = useState<IAppointment | null>(null)

  const { data: response, isLoading, error } = useQuery({
    queryKey: ["appointments", "doctor"],
    queryFn: getMyAppointments,
    refetchInterval: 60_000, // keep the queue fresh while the doctor works through it
  })
  const { data: prescriptionsResponse } = useQuery({ queryKey: ["prescriptions", "mine"], queryFn: getMyPrescriptions })

  const prescribed = useMemo(
    () => new Set((prescriptionsResponse?.data ?? []).map((p) => p.appointmentId)),
    [prescriptionsResponse],
  )

  // For the public waiting-room screen link (every appointment in this list is the doctor's own).
  const myDoctorId = response?.data?.find((a) => a.doctorId)?.doctorId
  const todayKey = now ? format(now, DAY_KEY) : null
  const selectedDay = pickedDay ?? todayKey

  const appointments = useMemo(() => response?.data ?? [], [response])

  const countsByDay = useMemo(() => {
    const counts = new Map<string, number>()
    for (const a of appointments) {
      if (a.status === "CANCELED") continue
      const key = dayKeyOf(a)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [appointments])

  const dayAppointments = useMemo(
    () =>
      appointments
        .filter((a) => dayKeyOf(a) === selectedDay)
        .sort((a, b) => ms(a.sessionStart) - ms(b.sessionStart) || ms(a.expectedTime) - ms(b.expectedTime)),
    [appointments, selectedDay],
  )

  const active = dayAppointments.filter((a) => a.status !== "CANCELED")
  const summary = {
    waiting: active.filter((a) => a.status === "SCHEDULED").length,
    inProgress: active.filter((a) => a.status === "INPROGRESS").length,
    completed: active.filter((a) => a.status === "COMPLETED").length,
    cancelled: dayAppointments.length - active.length,
  }
  const current = active.find((a) => a.status === "INPROGRESS")
  const next = active.find((a) => a.status === "SCHEDULED")

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => changeAppointmentStatusAction(id, status),
    onSuccess: (result, variables) => {
      if (!result.success) {
        toast.error(result.message)
        return
      }
      toast.success(variables.status === "INPROGRESS" ? "Consultation started" : "Consultation completed")
      void queryClient.invalidateQueries({ queryKey: ["appointments"] })
      void queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] })
    },
  })

  const stripDays = useMemo(() => {
    if (!now) return []
    return Array.from({ length: 7 }, (_, i) => addDays(new Date(now), i))
  }, [now])

  const shiftDay = (delta: number) => {
    if (!selectedDay) return
    setPickedDay(format(addDays(parseISO(selectedDay), delta), DAY_KEY))
  }

  if (error) return <QueryError />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient Queue"
        description="Who's coming and when, by session and serial. Start, complete or cancel each visit as you go."
        action={
          myDoctorId ? (
            <Button asChild variant="outline">
              <Link href={`/queue/${myDoctorId}`} target="_blank">
                <MonitorPlay className="h-4 w-4" />
                Waiting-room screen
              </Link>
            </Button>
          ) : undefined
        }
      />

      {/* Day picker */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2">
        <Button variant="outline" size="icon" className="shrink-0" onClick={() => shiftDay(-1)} aria-label="Previous day" disabled={!selectedDay}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {stripDays.map((day) => {
            const key = format(day, DAY_KEY)
            const count = countsByDay.get(key) ?? 0
            const selected = key === selectedDay
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPickedDay(key)}
                aria-pressed={selected}
                className={cn(
                  "flex min-w-[4.75rem] shrink-0 snap-start flex-col items-center rounded-xl border px-2.5 py-2 text-xs transition-colors",
                  selected ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
                )}
              >
                <span className="font-medium">{key === todayKey ? "Today" : format(day, "EEE")}</span>
                <span className="text-base font-semibold">{format(day, "d MMM")}</span>
                <span className={cn(selected ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {count} patient{count === 1 ? "" : "s"}
                </span>
              </button>
            )
          })}
        </div>
        <Button variant="outline" size="icon" className="shrink-0" onClick={() => shiftDay(1)} aria-label="Next day" disabled={!selectedDay}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        </div>
        <Input
          type="date"
          className="w-full bg-card sm:w-40"
          aria-label="Pick a date"
          value={selectedDay ?? ""}
          onChange={(event) => event.target.value && setPickedDay(event.target.value)}
        />
      </div>

      {(isLoading || !selectedDay) && <Skeleton className="h-64 rounded-xl" />}

      {!isLoading && selectedDay && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "Waiting", value: summary.waiting, tone: "text-blue-600 dark:text-blue-400" },
              { label: "In consultation", value: summary.inProgress, tone: "text-amber-600 dark:text-amber-400" },
              { label: "Completed", value: summary.completed, tone: "text-emerald-600 dark:text-emerald-400" },
              { label: "Cancelled", value: summary.cancelled, tone: "text-muted-foreground" },
            ].map((item) => (
              <Card key={item.label} className="gap-0 py-3 sm:py-4">
                <CardContent className="flex flex-col gap-1 px-4 sm:flex-row sm:items-baseline sm:justify-between sm:px-6">
                  <span className="text-xs text-muted-foreground sm:text-sm">{item.label}</span>
                  <span className={cn("text-xl font-bold tabular-nums sm:text-2xl", item.tone)}>{item.value}</span>
                </CardContent>
              </Card>
            ))}
          </div>

          {(current || next) && (
            <Card className="border-primary/30 bg-primary/5 py-4">
              <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                {current && (
                  <span>
                    <span className="text-muted-foreground">Now seeing: </span>
                    <strong>#{serialOf(current)} {current.patient?.name}</strong>
                  </span>
                )}
                {next && (
                  <span>
                    <span className="text-muted-foreground">Next up: </span>
                    <strong>#{serialOf(next)} {next.patient?.name}</strong> at {formatClinicTime(next.expectedTime)}
                  </span>
                )}
              </CardContent>
            </Card>
          )}

          {dayAppointments.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No patients booked for {format(parseISO(selectedDay), "EEEE, d MMMM")}.
              </CardContent>
            </Card>
          ) : (
            <ol className="space-y-3" aria-label={`Patients on ${selectedDay}`}>
              {dayAppointments.map((a, index) => {
                const startsSession = index === 0 || dayAppointments[index - 1].sessionStart !== a.sessionStart
                const isNext = a.id === next?.id
                const isCancelled = a.status === "CANCELED"
                const busy = statusMutation.isPending && statusMutation.variables?.id === a.id

                return (
                  <li key={a.id}>
                    {startsSession && (
                      <p className="mb-2 mt-4 text-sm font-semibold text-muted-foreground first:mt-0">Session {sessionLabel(a)}</p>
                    )}
                    <Card className={cn("py-4", isNext && "ring-2 ring-primary/40", isCancelled && "opacity-60")}>
                      <CardContent className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 sm:px-6">
                        <div className="flex shrink-0 items-center gap-3">
                          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <span className="text-[10px] font-medium uppercase">Serial</span>
                            <span className="text-xl font-bold leading-none tabular-nums">#{serialOf(a) ?? "—"}</span>
                          </div>
                          <div className="w-24">
                            <p className="text-lg font-semibold tabular-nums">{formatClinicTime(a.expectedTime)}</p>
                            <p className="text-xs text-muted-foreground">expected</p>
                          </div>
                        </div>

                        <div className="flex min-w-0 basis-full items-center gap-3 sm:basis-auto sm:min-w-48 sm:flex-1">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={a.patient?.profilePhoto ?? undefined} alt="" />
                            <AvatarFallback>{initials(a.patient?.name)}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{a.patient?.name ?? "Patient"}</p>
                            <p className="flex min-w-0 flex-wrap gap-x-3 text-xs text-muted-foreground">
                              {a.patient?.contactNumber && (
                                <a href={`tel:${a.patient.contactNumber}`} className="inline-flex items-center gap-1 hover:underline">
                                  <Phone className="h-3 w-3" />{a.patient.contactNumber}
                                </a>
                              )}
                              {a.patient?.email && (
                                <a href={`mailto:${a.patient.email}`} className="inline-flex min-w-0 max-w-full items-center gap-1 hover:underline">
                                  <Mail className="h-3 w-3 shrink-0" /><span className="truncate">{a.patient.email}</span>
                                </a>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <AppointmentStatusBadge status={a.status} />
                          <PaymentStatusBadge status={a.paymentStatus} />
                        </div>

                        <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto [&>button]:flex-1 sm:[&>button]:flex-none">
                          {a.status === "SCHEDULED" && (
                            <>
                              <Button size="sm" disabled={busy} onClick={() => statusMutation.mutate({ id: a.id, status: "INPROGRESS" })}>
                                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Start
                              </Button>
                              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setCancelling(a)}>
                                <XCircle className="h-4 w-4" /> Cancel
                              </Button>
                            </>
                          )}
                          {a.status === "INPROGRESS" && (
                            <Button size="sm" disabled={busy} onClick={() => statusMutation.mutate({ id: a.id, status: "COMPLETED" })}>
                              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Complete
                            </Button>
                          )}
                          {a.status === "COMPLETED" && !prescribed.has(a.id) && (
                            <Button size="sm" variant="outline" onClick={() => setPrescribing(a)}>
                              <FilePlus2 className="h-4 w-4" /> Prescribe
                            </Button>
                          )}
                          {a.status === "COMPLETED" && prescribed.has(a.id) && (
                            <span className="text-xs text-muted-foreground">Prescription sent</span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                )
              })}
            </ol>
          )}
        </>
      )}

      <ConfirmActionDialog
        open={!!cancelling}
        onOpenChange={(open) => !open && setCancelling(null)}
        title="Cancel this visit?"
        description={
          <>
            Cancel serial <strong>#{cancelling ? serialOf(cancelling) : ""}</strong> for <strong>{cancelling?.patient?.name}</strong>
            {cancelling?.expectedTime ? ` at ${formatClinicTime(cancelling.expectedTime)}` : ""}?
            The patient is emailed and the serial is freed for another booking.
            {cancelling?.paymentStatus === "PAID" && " They have already paid, so the clinic will need to arrange a refund."}
          </>
        }
        confirmLabel="Cancel visit"
        pendingLabel="Cancelling..."
        destructive
        action={() => changeAppointmentStatusAction(cancelling!.id, "CANCELED")}
        invalidateKeys={[["appointments"], ["dashboard-stats"]]}
        successMessage="Visit cancelled and patient notified"
      />

      <PrescriptionFormDialog
        open={!!prescribing}
        onOpenChange={(open) => !open && setPrescribing(null)}
        appointmentId={prescribing?.id}
        patientName={prescribing?.patient?.name}
      />
    </div>
  )
}

export default DoctorPatientQueue
