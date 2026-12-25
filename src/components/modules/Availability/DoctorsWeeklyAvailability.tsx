"use client"

import PageHeader from "@/components/shared/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WEEKDAYS, formatClockRange, toMinutes } from "@/lib/clinicTime"
import { getAllDoctorsAvailability } from "@/services/availability.services"
import { useQuery } from "@tanstack/react-query"
import { AlertCircle, Search } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"

const getInitials = (name?: string) =>
  (name ?? "DR").trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("")

/** Admin overview: each doctor's recurring week. Doctors edit their own; admins set office hours. */
const DoctorsWeeklyAvailability = () => {
  const [search, setSearch] = useState("")
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["all-doctors-availability"],
    queryFn: getAllDoctorsAvailability,
  })

  const settings = data?.data.settings
  const doctors = useMemo(() => {
    const term = search.trim().toLowerCase()
    const list = data?.data.doctors ?? []
    return term ? list.filter((d) => `${d.name} ${d.email} ${d.designation ?? ""}`.toLowerCase().includes(term)) : list
  }, [data, search])

  const isOutsideOffice = (start: string, end: string) =>
    Boolean(settings) &&
    (toMinutes(start) < toMinutes(settings!.officeStartTime) || toMinutes(end) > toMinutes(settings!.officeEndTime))

  type Doctor = (typeof doctors)[number]
  type Slot = Doctor["availabilities"][number]

  const doctorIdentity = (doctor: Doctor) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="size-9 shrink-0">
        <AvatarImage src={doctor.profilePhoto ?? undefined} alt="" />
        <AvatarFallback>{getInitials(doctor.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate font-medium">{doctor.name}</p>
        <p className="truncate text-xs text-muted-foreground">{doctor.designation || doctor.email}</p>
      </div>
    </div>
  )

  const sessionBadges = (daySlots: Slot[], inline = false) =>
    daySlots.length === 0 ? (
      <span className="text-xs text-muted-foreground">{inline ? "Off" : "—"}</span>
    ) : (
      <div className={inline ? "flex flex-wrap gap-1" : "flex flex-col items-start gap-1"}>
        {daySlots.map((slot) => (
          <Badge
            key={slot.id ?? `${slot.dayOfWeek}-${slot.startTime}`}
            variant={isOutsideOffice(slot.startTime, slot.endTime) ? "destructive" : "secondary"}
            className="h-auto whitespace-normal text-left font-normal leading-snug"
          >
            {formatClockRange(slot.startTime, slot.endTime)}
          </Badge>
        ))}
      </div>
    )

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Scheduling"
        title="Doctor Schedules"
        description="Each doctor's weekly sessions. Doctors set these themselves from their dashboard; they repeat every week."
        action={
          <Button asChild variant="outline">
            <Link href="/admin/dashboard/schedules-management">Office hours</Link>
          </Button>
        }
      />

      {settings && (
        <p className="text-sm text-muted-foreground">
          Office hours {formatClockRange(settings.officeStartTime, settings.officeEndTime)} · {settings.slotDurationMinutes} minutes per patient.
          Sessions marked <Badge variant="destructive" className="mx-1">outside hours</Badge> are only bookable within office hours.
        </p>
      )}

      <div className="relative w-full sm:max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search doctors"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="pl-9"
          aria-label="Search doctors"
        />
      </div>

      {isLoading && <Skeleton className="h-80 w-full rounded-2xl" />}

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Couldn&apos;t load doctor schedules</AlertTitle>
          <AlertDescription>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => void refetch()}>Try again</Button>
          </AlertDescription>
        </Alert>
      )}

      {data && (
        <div className="@container">
          {/* Wide: one row per doctor, one column per weekday. */}
          <Card className="hidden py-0 @4xl:block">
            <CardContent className="overflow-x-auto p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-48">Doctor</TableHead>
                    {WEEKDAYS.map((day) => (
                      <TableHead key={day.value} className="min-w-24">{day.short}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {doctors.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">No doctors found.</TableCell>
                    </TableRow>
                  )}
                  {doctors.map((doctor) => (
                    <TableRow key={doctor.id}>
                      <TableCell className="whitespace-normal">{doctorIdentity(doctor)}</TableCell>
                      {WEEKDAYS.map((day) => (
                        <TableCell key={day.value} className="align-top whitespace-normal">
                          {sessionBadges(doctor.availabilities.filter((slot) => slot.dayOfWeek === day.value))}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Narrow: one card per doctor with the week listed down the side. */}
          <div className="grid gap-3 @xl:grid-cols-2 @4xl:hidden">
            {doctors.length === 0 && (
              <Card className="border-dashed @xl:col-span-2">
                <CardContent className="py-10 text-center text-sm text-muted-foreground">No doctors found.</CardContent>
              </Card>
            )}
            {doctors.map((doctor) => (
              <Card key={doctor.id} className="gap-4 py-4">
                <CardContent className="space-y-4 px-4">
                  {doctorIdentity(doctor)}
                  <dl className="divide-y rounded-xl border">
                    {WEEKDAYS.map((day) => {
                      const daySlots = doctor.availabilities.filter((slot) => slot.dayOfWeek === day.value)
                      return (
                        <div key={day.value} className="flex items-start gap-3 px-3 py-2">
                          <dt className={`w-10 shrink-0 pt-0.5 text-xs font-semibold uppercase ${daySlots.length ? "" : "text-muted-foreground"}`}>
                            {day.short}
                          </dt>
                          <dd className="min-w-0 flex-1">{sessionBadges(daySlots, true)}</dd>
                        </div>
                      )
                    })}
                  </dl>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default DoctorsWeeklyAvailability
