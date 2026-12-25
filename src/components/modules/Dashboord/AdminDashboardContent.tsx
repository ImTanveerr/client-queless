"use client"

import { QueryError } from "@/components/shared/QueryStatus"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/format"
import { getMyStats } from "@/services/dashboard.services"
import { type IAdminDashboardData } from "@/types/dashboard.types"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, CalendarCheck2, CalendarClock, Inbox, ShieldCheck, Stethoscope, UserRound, Users, Wallet } from "lucide-react"
import Link from "next/link"
import {
  AppointmentRow,
  BookingsChart,
  DashboardGreeting,
  DashboardSkeleton,
  EmptyState,
  Kpi,
  KpiGrid,
  Panel,
  StatusBreakdown,
} from "./widgets"

export const ADMIN_STATS_KEY = ["dashboard-stats", "admin"] as const

interface Props {
  greeting: string
  dateLabel: string
  name?: string
}

const AdminDashboardContent = ({ greeting, dateLabel, name }: Props) => {
  const { data: response, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ADMIN_STATS_KEY,
    queryFn: () => getMyStats<IAdminDashboardData>(),
    staleTime: 30_000,
  })
  const data = response?.data

  if (isLoading) return <DashboardSkeleton />
  if (error || !data) return <QueryError onRetry={() => void refetch()} retrying={isFetching} />

  const { today } = data
  const waitingToday = today.scheduled + today.inProgress

  const people = [
    { label: "Doctors", value: data.doctorCount, icon: Stethoscope, href: "/admin/dashboard/doctors-management" },
    { label: "Patients", value: data.patientCount, icon: Users, href: "/admin/dashboard/patients-management" },
    {
      label: "Admins",
      value: data.adminCount,
      icon: ShieldCheck,
      href: "/admin/dashboard/admins-management",
      hint: data.superAdminCount !== undefined ? `${data.superAdminCount} super admin` : undefined,
    },
    { label: "All accounts", value: data.userCount, icon: UserRound },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardGreeting
        greeting={greeting}
        name={name?.split(" ")[0]}
        dateLabel={dateLabel}
        subtitle={
          today.total
            ? `${today.total} visit${today.total === 1 ? "" : "s"} booked for today across all chambers.`
            : "No visits booked for today yet."
        }
        action={
          <>
            <Button asChild>
              <Link href="/admin/dashboard/appointments-management">Appointments</Link>
            </Button>
            <Button asChild variant="outline" className="bg-background">
              <Link href="/admin/dashboard/schedules-management">Office hours</Link>
            </Button>
          </>
        }
      />

      <KpiGrid>
        <Kpi icon={CalendarClock} label="Today's visits" value={today.total} hint={`${waitingToday} waiting · ${today.completed} done`} tone="teal" />
        <Kpi icon={Wallet} label="Revenue" value={formatCurrency(data.totalRevenue)} hint={`${data.paymentCount} payment records`} tone="emerald" href="/admin/dashboard/payments-management" />
        <Kpi icon={CalendarCheck2} label="All appointments" value={data.appointmentCount} hint="Since launch" tone="cyan" href="/admin/dashboard/appointments-management" />
        <Kpi icon={Inbox} label="Awaiting payment" value={data.unpaidCount} hint="Active, not yet paid" tone="amber" href="/admin/dashboard/appointments-management" />
      </KpiGrid>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Panel title="Bookings" description="New appointments per month" className="lg:col-span-2">
          <BookingsChart data={data.barChartData} />
        </Panel>
        <Panel title="Appointment status" description="All appointments" contentClassName="flex flex-1 flex-col justify-center">
          <StatusBreakdown data={data.pieChartData} />
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Panel
          title="Latest bookings"
          description="Most recent appointments made by patients"
          action={{ href: "/admin/dashboard/appointments-management", label: "View all" }}
          className="lg:col-span-2"
        >
          {data.recentAppointments.length ? (
            <ul className="divide-y">
              {data.recentAppointments.map((a) => (
                <AppointmentRow key={a.id} appointment={a} show="both" />
              ))}
            </ul>
          ) : (
            <EmptyState icon={CalendarCheck2} text="No appointments yet." />
          )}
        </Panel>

        <Panel title="People" description="Active accounts on the platform">
          <ul className="space-y-2">
            {people.map(({ label, value, icon: Icon, href, hint }) => {
              const row = (
                <>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{label}</span>
                    {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
                  </span>
                  <span className="text-lg font-bold tabular-nums">{value}</span>
                  {href && <ArrowRight className="h-4 w-4 text-muted-foreground" />}
                </>
              )
              return (
                <li key={label}>
                  {href ? (
                    <Link href={href} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted/60">
                      {row}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 p-2 pr-9">{row}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

export default AdminDashboardContent
