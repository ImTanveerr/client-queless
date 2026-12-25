import { CLINIC_TIME_ZONE } from "@/lib/clinicTime"

/** Greeting and date label in clinic time. Computed on the server so it never mismatches on hydration. */
export const clinicGreeting = (now = new Date()) => {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: CLINIC_TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now))
  const greeting = hour < 5 ? "Good evening" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  const dateLabel = new Intl.DateTimeFormat("en-GB", { timeZone: CLINIC_TIME_ZONE, weekday: "long", day: "numeric", month: "long" }).format(now)
  return { greeting, dateLabel }
}
