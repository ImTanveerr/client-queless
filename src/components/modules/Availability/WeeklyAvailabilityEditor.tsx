"use client"

import { replaceMyAvailabilityAction } from "@/app/_actions/availability.actions"
import PageHeader from "@/components/shared/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { WEEKDAYS, formatClock, formatClockRange, sortSlots, toMinutes } from "@/lib/clinicTime"
import { getMyAvailability } from "@/services/availability.services"
import { type IAvailabilitySlot, type IClinicSettings, type Weekday } from "@/types/availability.types"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, Clock, Plus, Repeat, Save, Trash2, Users } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

interface DraftSlot {
  key: string
  dayOfWeek: Weekday
  startTime: string
  endTime: string
}

let draftCounter = 0
const toDraft = (slot: Pick<IAvailabilitySlot, "dayOfWeek" | "startTime" | "endTime">): DraftSlot => ({
  key: `slot-${++draftCounter}`,
  dayOfWeek: slot.dayOfWeek,
  startTime: slot.startTime,
  endTime: slot.endTime,
})

const fromMinutes = (total: number) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`

/** Same rules the backend enforces, so problems show up while editing. */
const validateSlot = (slot: DraftSlot, sameDay: DraftSlot[], settings: IClinicSettings): string | null => {
  if (!slot.startTime || !slot.endTime) return "Pick a start and end time."
  const start = toMinutes(slot.startTime)
  const end = toMinutes(slot.endTime)
  if (start >= end) return "End time must be after start time."
  if (start < toMinutes(settings.officeStartTime) || end > toMinutes(settings.officeEndTime)) {
    return `Must be within office hours (${formatClockRange(settings.officeStartTime, settings.officeEndTime)}).`
  }
  if (end - start < settings.slotDurationMinutes) {
    return `Must be at least ${settings.slotDurationMinutes} minutes (one patient).`
  }
  const overlaps = sameDay.some(
    (other) =>
      other.key !== slot.key &&
      other.startTime &&
      other.endTime &&
      start < toMinutes(other.endTime) &&
      toMinutes(other.startTime) < end,
  )
  return overlaps ? "Overlaps another session on this day." : null
}

const patientsPerSession = (slot: DraftSlot, settings: IClinicSettings) =>
  slot.startTime && slot.endTime
    ? Math.max(0, Math.floor((toMinutes(slot.endTime) - toMinutes(slot.startTime)) / settings.slotDurationMinutes))
    : 0

const serialize = (slots: DraftSlot[]) =>
  JSON.stringify(sortSlots(slots).map(({ dayOfWeek, startTime, endTime }) => [dayOfWeek, startTime, endTime]))

const WeeklyAvailabilityEditor = () => {
  const queryClient = useQueryClient()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-availability"],
    queryFn: getMyAvailability,
  })

  const settings = data?.data.settings
  const savedSlots = data?.data.slots

  // Local edits; null means "showing what's saved".
  const [draft, setDraft] = useState<DraftSlot[] | null>(null)
  const slots = useMemo(() => draft ?? (savedSlots ?? []).map(toDraft), [draft, savedSlots])
  const isDirty = draft !== null && serialize(draft) !== serialize((savedSlots ?? []).map(toDraft))

  const errors = useMemo(() => {
    const map = new Map<string, string>()
    if (!settings) return map
    for (const slot of slots) {
      const sameDay = slots.filter((other) => other.dayOfWeek === slot.dayOfWeek)
      const error = validateSlot(slot, sameDay, settings)
      if (error) map.set(slot.key, error)
    }
    return map
  }, [slots, settings])

  const saveMutation = useMutation({ mutationFn: replaceMyAvailabilityAction })

  const update = (next: DraftSlot[]) => setDraft(next)

  const addSession = (day: Weekday) => {
    if (!settings) return
    const daySlots = sortSlots(slots.filter((slot) => slot.dayOfWeek === day))
    // Start after the day's last session, or at office opening; default to two hours (clipped).
    const officeEnd = toMinutes(settings.officeEndTime)
    const start = daySlots.length
      ? toMinutes(daySlots[daySlots.length - 1].endTime || settings.officeStartTime)
      : toMinutes(settings.officeStartTime)
    if (start + settings.slotDurationMinutes > officeEnd) {
      toast.error("No room left in office hours on this day.")
      return
    }
    const end = Math.min(start + 120, officeEnd)
    update([...slots, toDraft({ dayOfWeek: day, startTime: fromMinutes(start), endTime: fromMinutes(end) })])
  }

  const copyDayToAll = (day: Weekday) => {
    const source = slots.filter((slot) => slot.dayOfWeek === day)
    const targets = WEEKDAYS.map((d) => d.value).filter((d) => d !== day && !slots.some((slot) => slot.dayOfWeek === d))
    if (targets.length === 0) {
      toast.info("Every other day already has sessions.")
      return
    }
    update([...slots, ...targets.flatMap((target) => source.map((slot) => toDraft({ ...slot, dayOfWeek: target })))])
    toast.success(`Copied to ${targets.length} empty day${targets.length === 1 ? "" : "s"}. Remember to save.`)
  }

  const handleSave = async () => {
    if (errors.size > 0) {
      toast.error("Fix the highlighted sessions first.")
      return
    }
    const result = await saveMutation.mutateAsync({
      slots: slots.map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime })),
    })
    if (!result.success) {
      toast.error(result.message)
      return
    }
    queryClient.setQueryData(["my-availability"], result)
    setDraft(null)
    toast.success(result.message || "Weekly schedule saved")
  }

  const header = (
    <PageHeader
      eyebrow="Availability"
      title="My Weekly Schedule"
      description="Pick the days and times you see patients. It repeats every week until you change it. Patients get serial numbers in booking order: the 1st is seen at the session start, the 2nd one slot later, and so on."
      action={
        <Button type="button" onClick={() => void handleSave()} disabled={!isDirty || saveMutation.isPending || errors.size > 0}>
          <Save className="size-4" />
          {saveMutation.isPending ? "Saving..." : "Save schedule"}
        </Button>
      }
    />
  )

  if (isLoading) {
    return (
      <div className="space-y-4">
        {header}
        <Skeleton className="h-20 w-full rounded-2xl" />
        {WEEKDAYS.map((day) => (
          <Skeleton key={day.value} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    )
  }

  if (isError || !settings) {
    return (
      <div className="space-y-4">
        {header}
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Couldn&apos;t load your schedule</AlertTitle>
          <AlertDescription>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => void refetch()}>Try again</Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const weeklyPatients = slots.reduce((sum, slot) => sum + (errors.has(slot.key) ? 0 : patientsPerSession(slot, settings)), 0)

  return (
    <div className="space-y-5">
      {header}

      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Clock className="size-5" /></span>
            <div>
              <p className="text-xs text-muted-foreground">Office hours (set by admin)</p>
              <p className="font-semibold">{formatClockRange(settings.officeStartTime, settings.officeEndTime)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Users className="size-5" /></span>
            <div>
              <p className="text-xs text-muted-foreground">Time per patient (set by admin)</p>
              <p className="font-semibold">{settings.slotDurationMinutes} minutes</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Repeat className="size-5" /></span>
            <div>
              <p className="text-xs text-muted-foreground">Patients per week</p>
              <p className="font-semibold">{weeklyPatients}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {isDirty && (
        <Alert>
          <AlertCircle className="size-4" />
          <AlertTitle>Unsaved changes</AlertTitle>
          <AlertDescription>
            Patients who already booked keep their serial and time. Changes apply to new bookings.
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => void handleSave()} disabled={saveMutation.isPending || errors.size > 0}>Save</Button>
              <Button size="sm" variant="outline" onClick={() => setDraft(null)}>Discard</Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-3">
        {WEEKDAYS.map((day) => {
          const daySlots = slots.filter((slot) => slot.dayOfWeek === day.value)
          return (
            <Card key={day.value} className={daySlots.length ? "" : "bg-muted/30"}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 px-4 sm:px-6">
                <div>
                  <CardTitle className="text-base">{day.label}</CardTitle>
                  <CardDescription>
                    {daySlots.length === 0 ? "Off" : `${daySlots.length} session${daySlots.length === 1 ? "" : "s"}`}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  {daySlots.length > 0 && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => copyDayToAll(day.value)}>
                      Copy to empty days
                    </Button>
                  )}
                  <Button type="button" size="sm" variant="outline" onClick={() => addSession(day.value)}>
                    <Plus className="size-4" /> Add session
                  </Button>
                </div>
              </CardHeader>
              {daySlots.length > 0 && (
                <CardContent className="space-y-3 px-4 sm:px-6">
                  {sortSlots(daySlots).map((slot) => {
                    const error = errors.get(slot.key)
                    const patients = patientsPerSession(slot, settings)
                    const setField = (field: "startTime" | "endTime", value: string) =>
                      update(slots.map((item) => (item.key === slot.key ? { ...item, [field]: value } : item)))
                    return (
                      <div key={slot.key} className={`rounded-xl border p-3 ${error ? "border-destructive/60 bg-destructive/5" : ""}`}>
                        <div className="grid grid-cols-2 items-end gap-x-2 gap-y-2 sm:flex sm:flex-wrap sm:gap-3">
                          <label className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground">
                            From
                            <Input
                              type="time"
                              step={300}
                              min={settings.officeStartTime}
                              max={settings.officeEndTime}
                              value={slot.startTime}
                              onChange={(event) => setField("startTime", event.target.value)}
                              className="w-full bg-card sm:w-36"
                              aria-label={`${day.label} session start`}
                            />
                          </label>
                          <label className="grid min-w-0 gap-1 text-xs font-medium text-muted-foreground">
                            To
                            <Input
                              type="time"
                              step={300}
                              min={settings.officeStartTime}
                              max={settings.officeEndTime}
                              value={slot.endTime}
                              onChange={(event) => setField("endTime", event.target.value)}
                              className="w-full bg-card sm:w-36"
                              aria-label={`${day.label} session end`}
                            />
                          </label>
                          <div className="order-last min-w-0 text-sm sm:order-none sm:flex-1 sm:pb-2">
                            {!error && (
                              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
                                <span>{formatClockRange(slot.startTime, slot.endTime)}</span>
                                <Badge variant="secondary">{patients} patient{patients === 1 ? "" : "s"}</Badge>
                                <span className="text-xs">serial 1 at {formatClock(slot.startTime)}</span>
                              </span>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="order-last justify-self-end sm:order-none"
                            onClick={() => update(slots.filter((item) => item.key !== slot.key))}
                            aria-label={`Remove ${day.label} session`}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
                      </div>
                    )
                  })}
                </CardContent>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export default WeeklyAvailabilityEditor
