import { type IAvailabilitySlot, type Weekday } from "@/types/availability.types"

/** The clinic's time zone. Sessions and expected times are shown in it, whatever the viewer's zone. */
export const CLINIC_TIME_ZONE = "Asia/Dhaka"

/** The clinic's week starts on Saturday. */
export const WEEKDAYS: Array<{ value: Weekday; label: string; short: string }> = [
  { value: "SATURDAY", label: "Saturday", short: "Sat" },
  { value: "SUNDAY", label: "Sunday", short: "Sun" },
  { value: "MONDAY", label: "Monday", short: "Mon" },
  { value: "TUESDAY", label: "Tuesday", short: "Tue" },
  { value: "WEDNESDAY", label: "Wednesday", short: "Wed" },
  { value: "THURSDAY", label: "Thursday", short: "Thu" },
  { value: "FRIDAY", label: "Friday", short: "Fri" },
]

export const weekdayLabel = (day: Weekday, short = false) => {
  const entry = WEEKDAYS.find((item) => item.value === day)
  return short ? (entry?.short ?? day) : (entry?.label ?? day)
}

export const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

/** "18:30" -> "6:30 PM" */
export const formatClock = (time?: string | null) => {
  if (!time) return "—"
  const [hours, minutes] = time.split(":").map(Number)
  const suffix = hours >= 12 ? "PM" : "AM"
  const h12 = hours % 12 === 0 ? 12 : hours % 12
  return `${h12}:${String(minutes).padStart(2, "0")} ${suffix}`
}

export const formatClockRange = (start?: string | null, end?: string | null) =>
  `${formatClock(start)} – ${formatClock(end)}`

/** "2026-12-12" -> "Saturday, 12 Dec" (no time-zone shifts: it's a calendar date). */
export const formatDateKey = (dateKey: string, options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "short" }) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${dateKey}T00:00:00.000Z`))

const toDate = (value?: string | Date | null) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** An instant shown in clinic time, e.g. "6:40 PM". */
export const formatClinicTime = (value?: string | Date | null) => {
  const date = toDate(value)
  return date
    ? new Intl.DateTimeFormat("en-US", { timeZone: CLINIC_TIME_ZONE, hour: "numeric", minute: "2-digit" }).format(date)
    : "—"
}

/** An instant shown in clinic time, e.g. "Sat, 12 Dec 2026". */
export const formatClinicDate = (value?: string | Date | null) => {
  const date = toDate(value)
  return date
    ? new Intl.DateTimeFormat("en-GB", { timeZone: CLINIC_TIME_ZONE, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(date)
    : "—"
}

/** e.g. "Sat, 12 Dec 2026 · 6:40 PM" */
export const formatClinicDateTime = (value?: string | Date | null) => {
  const date = toDate(value)
  return date ? `${formatClinicDate(date)} · ${formatClinicTime(date)}` : "—"
}

/** The clinic-local calendar day of an instant, "YYYY-MM-DD". */
export const clinicDateKey = (value?: string | Date | null) => {
  const date = toDate(value)
  return date ? new Intl.DateTimeFormat("en-CA", { timeZone: CLINIC_TIME_ZONE }).format(date) : ""
}

export const sortSlots = <T extends Pick<IAvailabilitySlot, "dayOfWeek" | "startTime">>(slots: T[]) =>
  [...slots].sort(
    (a, b) =>
      WEEKDAYS.findIndex((d) => d.value === a.dayOfWeek) - WEEKDAYS.findIndex((d) => d.value === b.dayOfWeek) ||
      a.startTime.localeCompare(b.startTime),
  )
