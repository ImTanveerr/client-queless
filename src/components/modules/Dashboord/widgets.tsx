"use client"

import { AppointmentStatusBadge } from "@/components/shared/cell/AppointmentStatusBadge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatClinicDate, formatClinicTime } from "@/lib/clinicTime"
import { cn } from "@/lib/utils"
import { type BarChartData, type IDashboardAppointment, type PieChartData } from "@/types/dashboard.types"
import { ArrowRight, type LucideIcon } from "lucide-react"
import Link from "next/link"
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

// ------------------------------------------------------------------ header

export const DashboardGreeting = ({
  greeting,
  name,
  dateLabel,
  subtitle,
  action,
}: {
  greeting: string
  name?: string
  dateLabel: string
  subtitle: string
  action?: React.ReactNode
}) => (
  <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-teal-50 via-white to-cyan-50 p-5 ring-1 ring-teal-100 sm:p-7 dark:from-teal-950/70 dark:via-card dark:to-cyan-950/50 dark:ring-teal-900">
    <div className="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-teal-200/40 blur-3xl dark:bg-teal-500/10" aria-hidden="true" />
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">{dateLabel}</p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {greeting}
          {name ? <span className="text-teal-700 dark:text-teal-300">, {name}</span> : null}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">{subtitle}</p>
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{action}</div>}
    </div>
  </section>
)

// ------------------------------------------------------------------ KPI tiles

const TONES = {
  teal: "bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
  cyan: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  violet: "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  rose: "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
  emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
} as const

export type Tone = keyof typeof TONES

export const Kpi = ({
  icon: Icon,
  label,
  value,
  hint,
  tone = "teal",
  href,
}: {
  icon: LucideIcon
  label: string
  value: React.ReactNode
  hint?: string
  tone?: Tone
  href?: string
}) => {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium leading-tight text-muted-foreground sm:text-sm">{label}</p>
        <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9", TONES[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 truncate text-xl font-bold tracking-tight tabular-nums sm:text-2xl">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
    </>
  )
  const className =
    "block min-w-0 rounded-2xl border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_0_rgb(15_23_42/0.04)] sm:p-5"
  return href ? (
    <Link href={href} className={cn(className, "transition-colors hover:border-teal-300 dark:hover:border-teal-700 focus-visible:outline-2 focus-visible:outline-ring")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}

export const KpiGrid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{children}</div>
)

// ------------------------------------------------------------------ panels

export const Panel = ({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: {
  title: string
  description?: string
  action?: { href: string; label: string }
  children: React.ReactNode
  className?: string
  contentClassName?: string
}) => (
  <Card className={cn("min-w-0 gap-4", className)}>
    <CardHeader className="flex flex-row items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </div>
      {action && (
        <Button asChild variant="ghost" size="sm" className="-mr-2 shrink-0 text-teal-700 dark:text-teal-300">
          <Link href={action.href}>
            {action.label} <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      )}
    </CardHeader>
    <CardContent className={contentClassName}>{children}</CardContent>
  </Card>
)

export const EmptyState = ({ icon: Icon, text, action }: { icon: LucideIcon; text: string; action?: { href: string; label: string } }) => (
  <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-8 text-center">
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
      <Icon className="h-5 w-5" />
    </span>
    <p className="max-w-xs text-sm text-muted-foreground">{text}</p>
    {action && (
      <Button asChild size="sm">
        <Link href={action.href}>{action.label}</Link>
      </Button>
    )}
  </div>
)

const initials = (name?: string | null) =>
  (name ?? "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")

export const PersonAvatar = ({ name, photo, className }: { name?: string | null; photo?: string | null; className?: string }) => (
  <Avatar className={cn("h-9 w-9", className)}>
    <AvatarImage src={photo ?? undefined} alt="" className="object-cover" />
    <AvatarFallback className="bg-teal-100 text-xs font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">{initials(name)}</AvatarFallback>
  </Avatar>
)

/** One appointment line: serial · person · time · status. Shows the patient or the doctor. */
export const AppointmentRow = ({
  appointment,
  show,
  timeOnly = false,
}: {
  appointment: IDashboardAppointment
  show: "patient" | "doctor" | "both"
  timeOnly?: boolean
}) => {
  const person = show === "doctor" ? appointment.doctor : appointment.patient
  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100 dark:bg-teal-950 dark:text-teal-300 dark:ring-teal-900">
        <span className="text-[8px] font-semibold uppercase leading-none tracking-wide opacity-70">No.</span>
        <span className="text-sm font-bold leading-tight tabular-nums">{appointment.tokenNumber ?? "—"}</span>
      </span>
      <PersonAvatar name={person?.name} photo={person?.profilePhoto} className="hidden sm:flex" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {person?.name ?? "—"}
          {show === "both" && appointment.doctor && (
            <span className="block truncate font-normal text-muted-foreground sm:inline"> with {appointment.doctor.name}</span>
          )}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {timeOnly
            ? formatClinicTime(appointment.expectedTime)
            : `${formatClinicDate(appointment.expectedTime)} · ${formatClinicTime(appointment.expectedTime)}`}
          {appointment.paymentStatus === "UNPAID" && appointment.status !== "CANCELED" && (
            <span className="text-amber-700 dark:text-amber-300"> · Unpaid</span>
          )}
        </p>
      </div>
      <div className="shrink-0">
        <AppointmentStatusBadge status={appointment.status} />
      </div>
    </li>
  )
}

// ------------------------------------------------------------------ charts

const STATUS_META: Record<string, { label: string; color: string }> = {
  SCHEDULED: { label: "Scheduled", color: "#0d9488" },
  INPROGRESS: { label: "In progress", color: "#f59e0b" },
  COMPLETED: { label: "Completed", color: "#10b981" },
  CANCELED: { label: "Canceled", color: "#f43f5e" },
}
const STATUS_ORDER = ["SCHEDULED", "INPROGRESS", "COMPLETED", "CANCELED"]

/** Donut + legend with counts and shares. */
export const StatusBreakdown = ({ data }: { data: PieChartData[] }) => {
  const rows = STATUS_ORDER.map((status) => ({
    status,
    ...STATUS_META[status],
    count: data.find((d) => d.status === status)?.count ?? 0,
  }))
  const total = rows.reduce((sum, r) => sum + r.count, 0)

  if (!total) return <p className="py-8 text-center text-sm text-muted-foreground">No appointments yet.</p>

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows.filter((r) => r.count)} dataKey="count" nameKey="label" innerRadius="68%" outerRadius="100%" paddingAngle={2} stroke="none" isAnimationActive={false}>
              {rows.filter((r) => r.count).map((r) => <Cell key={r.status} fill={r.color} />)}
            </Pie>
            <Tooltip formatter={(value) => [value, "Appointments"]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums">{total}</span>
          <span className="text-[11px] text-muted-foreground">total</span>
        </div>
      </div>
      <ul className="w-full space-y-2.5">
        {rows.map((r) => (
          <li key={r.status} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
            <span className="flex-1 text-muted-foreground">{r.label}</span>
            <span className="font-semibold tabular-nums">{r.count}</span>
            <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{Math.round((r.count / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "short", timeZone: "UTC" })
}

/** Bookings per month (last 12 months). */
export const BookingsChart = ({ data }: { data: BarChartData[] }) => {
  const rows = data.map((d) => ({ month: monthLabel(d.month), key: d.month, bookings: Number(d.count) }))
  const total = rows.reduce((sum, r) => sum + r.bookings, 0)
  const thisMonth = rows.at(-1)?.bookings ?? 0
  const lastMonth = rows.at(-2)?.bookings ?? 0

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-1">
        <div>
          <p className="text-2xl font-bold tabular-nums">{total}</p>
          <p className="text-xs text-muted-foreground">bookings in 12 months</p>
        </div>
        <div>
          <p className="text-sm font-semibold tabular-nums">
            {thisMonth} <span className="font-normal text-muted-foreground">this month</span>
          </p>
          <p className="text-xs text-muted-foreground">{lastMonth} last month</p>
        </div>
      </div>
      {total === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">No bookings in the last 12 months.</p>
      ) : (
        <div className="h-52 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} interval="preserveStartEnd" minTickGap={4} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} width={28} />
              <Tooltip cursor={{ fill: "rgb(13 148 136 / 0.06)" }} formatter={(value) => [value, "Bookings"]} />
              <Bar dataKey="bookings" fill="#0d9488" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ skeleton

export const DashboardSkeleton = () => (
  <div className="space-y-4 sm:space-y-6" aria-busy="true" aria-label="Loading dashboard">
    <Skeleton className="h-32 rounded-3xl" />
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
    </div>
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
      <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  </div>
)
