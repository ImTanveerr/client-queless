import { WEEKDAYS, formatClockRange, sortSlots } from "@/lib/clinicTime"
import { cn } from "@/lib/utils"
import { type IAvailabilitySlot } from "@/types/availability.types"

/** Groups sessions with the same hours: "Sat, Mon, Wed" · "8:00 PM – 11:00 PM". */
export const groupSessions = (slots: IAvailabilitySlot[]) => {
  const groups = new Map<string, { range: string; days: string[] }>()
  for (const slot of sortSlots(slots)) {
    const key = `${slot.startTime}-${slot.endTime}`
    const day = WEEKDAYS.find((w) => w.value === slot.dayOfWeek)?.short ?? slot.dayOfWeek
    const group = groups.get(key) ?? { range: formatClockRange(slot.startTime, slot.endTime), days: [] }
    if (!group.days.includes(day)) group.days.push(day)
    groups.set(key, group)
  }
  return [...groups.values()]
}

/** Seven-day strip (clinic week starts Saturday) with chamber days highlighted. */
export const WeekStrip = ({ slots, className }: { slots: IAvailabilitySlot[]; className?: string }) => {
  const activeDays = new Set(slots.map((slot) => slot.dayOfWeek))
  return (
    <div className={cn("grid grid-cols-7 gap-1", className)} aria-label="Chamber days">
      {WEEKDAYS.map((day) => {
        const active = activeDays.has(day.value)
        return (
          <span
            key={day.value}
            title={`${day.label}${active ? " — in chamber" : ""}`}
            className={cn(
              "flex h-8 items-center justify-center rounded-lg text-[11px] font-semibold",
              active ? "bg-teal-700 text-white" : "bg-muted text-muted-foreground",
            )}
          >
            <span aria-hidden="true">{day.short.slice(0, 2)}</span>
            <span className="sr-only">{day.label}: {active ? "available" : "no chamber"}</span>
          </span>
        )
      })}
    </div>
  )
}

/** Week strip plus grouped session times. */
export const ChamberHours = ({ slots, maxRows = 3 }: { slots: IAvailabilitySlot[]; maxRows?: number }) => {
  const groups = groupSessions(slots)
  return (
    <div>
      <WeekStrip slots={slots} />
      <ul className="mt-3 space-y-1">
        {groups.slice(0, maxRows).map((group) => (
          <li key={group.range} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
            <span className="whitespace-nowrap font-medium text-foreground">{group.days.join(", ")}</span>
            <span className="whitespace-nowrap text-muted-foreground">{group.range}</span>
          </li>
        ))}
        {groups.length > maxRows && <li className="text-xs text-muted-foreground">+{groups.length - maxRows} more</li>}
      </ul>
    </div>
  )
}
