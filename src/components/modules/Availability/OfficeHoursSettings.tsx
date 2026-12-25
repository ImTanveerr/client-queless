"use client"

import { updateClinicSettingsAction } from "@/app/_actions/availability.actions"
import PageHeader from "@/components/shared/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { formatClock, formatClockRange, toMinutes } from "@/lib/clinicTime"
import { getClinicSettings } from "@/services/availability.services"
import { type IClinicSettings } from "@/types/availability.types"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, Save } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

type FormValues = Pick<IClinicSettings, "officeStartTime" | "officeEndTime" | "slotDurationMinutes" | "bookingWindowDays">

const validate = (values: FormValues): string | null => {
  if (!values.officeStartTime || !values.officeEndTime) return "Set both opening and closing times."
  if (toMinutes(values.officeStartTime) >= toMinutes(values.officeEndTime)) return "Closing time must be after opening time."
  if (!Number.isInteger(values.slotDurationMinutes) || values.slotDurationMinutes < 5 || values.slotDurationMinutes > 240) {
    return "Time per patient must be between 5 and 240 minutes."
  }
  if (values.slotDurationMinutes > toMinutes(values.officeEndTime) - toMinutes(values.officeStartTime)) {
    return "Time per patient can't be longer than the office day."
  }
  if (!Number.isInteger(values.bookingWindowDays) || values.bookingWindowDays < 1 || values.bookingWindowDays > 60) {
    return "Booking window must be between 1 and 60 days."
  }
  return null
}

const OfficeHoursSettings = () => {
  const queryClient = useQueryClient()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["clinic-settings"],
    queryFn: getClinicSettings,
  })
  const saved = data?.data

  const [draft, setDraft] = useState<FormValues | null>(null)
  const values: FormValues | null = draft ?? (saved ? {
    officeStartTime: saved.officeStartTime,
    officeEndTime: saved.officeEndTime,
    slotDurationMinutes: saved.slotDurationMinutes,
    bookingWindowDays: saved.bookingWindowDays,
  } : null)

  const mutation = useMutation({ mutationFn: updateClinicSettingsAction })
  const error = values ? validate(values) : null

  const setField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    if (values) setDraft({ ...values, [field]: value })
  }

  const handleSave = async () => {
    if (!values || error) return
    const result = await mutation.mutateAsync(values)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    queryClient.setQueryData(["clinic-settings"], { ...result, data: result.data.settings })
    await queryClient.invalidateQueries({ queryKey: ["all-doctors-availability"] })
    setDraft(null)
    if (result.data.doctorsOutsideOfficeHours > 0) {
      toast.warning(result.message, { duration: 8000 })
    } else {
      toast.success(result.message || "Office hours updated")
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Scheduling"
        title="Office Hours"
        description="Set when the clinic is open and how long each patient gets. Doctors choose their weekly sessions inside these hours; they can't change them."
      />

      {isLoading && <Skeleton className="h-72 w-full max-w-2xl rounded-2xl" />}

      {isError && (
        <Alert variant="destructive" className="max-w-2xl">
          <AlertCircle className="size-4" />
          <AlertTitle>Couldn&apos;t load office hours</AlertTitle>
          <AlertDescription>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => void refetch()}>Try again</Button>
          </AlertDescription>
        </Alert>
      )}

      {values && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base">Clinic schedule</CardTitle>
            <CardDescription>
              Currently open {formatClockRange(saved?.officeStartTime, saved?.officeEndTime)}, {saved?.slotDurationMinutes} minutes per patient.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="officeStartTime">Opens at</Label>
              <Input
                id="officeStartTime"
                type="time"
                step={300}
                value={values.officeStartTime}
                onChange={(event) => setField("officeStartTime", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="officeEndTime">Closes at</Label>
              <Input
                id="officeEndTime"
                type="time"
                step={300}
                value={values.officeEndTime}
                onChange={(event) => setField("officeEndTime", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slotDurationMinutes">Minutes per patient</Label>
              <Input
                id="slotDurationMinutes"
                type="number"
                min={5}
                max={240}
                step={5}
                value={Number.isNaN(values.slotDurationMinutes) ? "" : values.slotDurationMinutes}
                onChange={(event) => setField("slotDurationMinutes", event.target.valueAsNumber)}
              />
              <p className="text-xs text-muted-foreground">
                Serial 1 is expected at the session start, serial 2 {values.slotDurationMinutes || "…"} minutes later, and so on.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bookingWindowDays">Patients can book up to (days ahead)</Label>
              <Input
                id="bookingWindowDays"
                type="number"
                min={1}
                max={60}
                value={Number.isNaN(values.bookingWindowDays) ? "" : values.bookingWindowDays}
                onChange={(event) => setField("bookingWindowDays", event.target.valueAsNumber)}
              />
            </div>
            {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
            {!error && draft && (
              <p className="text-sm text-muted-foreground sm:col-span-2">
                New hours: {formatClock(values.officeStartTime)} – {formatClock(values.officeEndTime)}. Existing bookings keep their times;
                parts of doctors&apos; sessions outside the new hours stop being bookable until the doctor adjusts them.
              </p>
            )}
          </CardContent>
          <CardFooter className="gap-2">
            <Button type="button" onClick={() => void handleSave()} disabled={!draft || Boolean(error) || mutation.isPending}>
              <Save className="size-4" />
              {mutation.isPending ? "Saving..." : "Save office hours"}
            </Button>
            {draft && (
              <Button type="button" variant="outline" onClick={() => setDraft(null)} disabled={mutation.isPending}>
                Discard
              </Button>
            )}
          </CardFooter>
        </Card>
      )}
    </div>
  )
}

export default OfficeHoursSettings
