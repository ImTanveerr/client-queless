"use client"

import { QueryError } from "@/components/shared/QueryStatus"
import RatingStars from "@/components/shared/RatingStars"
import { PaymentStatusBadge } from "@/components/shared/cell/AppointmentStatusBadge"
import { Button } from "@/components/ui/button"
import { formatClinicDate, formatClinicTime } from "@/lib/clinicTime"
import { formatCurrency, formatDate } from "@/lib/format"
import { getMyStats } from "@/services/dashboard.services"
import { type IDoctorDashboardData, type IPatientDashboardData } from "@/types/dashboard.types"
import { useQuery } from "@tanstack/react-query"
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  CalendarPlus,
  Clock,
  Download,
  FileText,
  HeartPulse,
  MessageSquareQuote,
  Star,
  Stethoscope,
  Ticket,
  Users,
  Wallet,
} from "lucide-react"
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
  PersonAvatar,
  StatusBreakdown,
} from "./widgets"

interface Props {
  greeting: string
  dateLabel: string
  name?: string
}

// ================================================================== doctor

export const DoctorDashboardContent = ({ greeting, dateLabel, name }: Props) => {
  const { data: response, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["dashboard-stats", "doctor"],
    queryFn: () => getMyStats<IDoctorDashboardData>(),
    staleTime: 30_000,
  })
  const data = response?.data

  if (isLoading) return <DashboardSkeleton />
  if (error || !data) return <QueryError onRetry={() => void refetch()} retrying={isFetching} />

  const queue = data.todayQueue
  const done = queue.filter((a) => a.status === "COMPLETED").length
  const serving = queue.find((a) => a.status === "INPROGRESS")
  const next = queue.find((a) => a.status === "SCHEDULED")

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardGreeting
        greeting={greeting}
        name={name ? `Dr. ${name.replace(/^Dr\.?\s*/i, "").split(" ")[0]}` : undefined}
        dateLabel={dateLabel}
        subtitle={
          queue.length
            ? `${queue.length} patient${queue.length === 1 ? "" : "s"} in today's chamber · ${done} seen so far.`
            : "No patients booked for today."
        }
        action={
          <Button asChild>
            <Link href="/doctor/dashboard/patient-queue">
              Patient queue <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <KpiGrid>
        <Kpi icon={Ticket} label="Today's patients" value={queue.length} hint={`${done} seen · ${queue.length - done} to go`} tone="teal" href="/doctor/dashboard/patient-queue" />
        <Kpi icon={CalendarCheck2} label="Upcoming" value={data.upcomingCount} hint={`${data.appointmentCount} all time`} tone="cyan" href="/doctor/dashboard/appointments" />
        <Kpi icon={Wallet} label="Earnings" value={formatCurrency(data.totalRevenue)} hint={`${data.patientCount} unique patients`} tone="emerald" />
        <Kpi
          icon={Star}
          label="Rating"
          value={data.averageRating ? data.averageRating.toFixed(1) : "New"}
          hint={`${data.reviewCount} review${data.reviewCount === 1 ? "" : "s"}`}
          tone="amber"
          href="/doctor/dashboard/my-reviews"
        />
      </KpiGrid>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Panel
          title="Today's queue"
          description={
            serving
              ? `Now serving #${serving.tokenNumber} · ${serving.patient?.name ?? "patient"}`
              : next
                ? `Next up: #${next.tokenNumber} at ${formatClinicTime(next.expectedTime)}`
                : "In serial order"
          }
          action={{ href: "/doctor/dashboard/patient-queue", label: "Open" }}
          className="lg:col-span-2"
        >
          {queue.length ? (
            <ul className="divide-y">
              {queue.slice(0, 8).map((a) => (
                <AppointmentRow key={a.id} appointment={a} show="patient" timeOnly />
              ))}
              {queue.length > 8 && (
                <li className="pt-3 text-center text-xs text-muted-foreground">+{queue.length - 8} more in the queue</li>
              )}
            </ul>
          ) : (
            <EmptyState icon={Users} text="No patients booked for today. Upcoming bookings appear here on the day." />
          )}
        </Panel>

        <Panel title="Appointment status" description="All your appointments" contentClassName="flex flex-1 flex-col justify-center">
          <StatusBreakdown data={data.appointmentStatusDistribution} />
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Panel title="Bookings" description="Appointments booked with you per month" className="lg:col-span-2">
          <BookingsChart data={data.barChartData} />
        </Panel>

        <Panel title="Recent reviews" action={data.reviewCount ? { href: "/doctor/dashboard/my-reviews", label: "All" } : undefined}>
          {data.recentReviews.length ? (
            <ul className="space-y-4">
              {data.recentReviews.map((review) => (
                <li key={review.id} className="flex gap-3">
                  <PersonAvatar name={review.patient?.name} photo={review.patient?.profilePhoto} className="h-8 w-8" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-2">
                      <p className="truncate text-sm font-medium">{review.patient?.name ?? "Patient"}</p>
                      <RatingStars value={review.rating} />
                    </div>
                    {review.comment && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{review.comment}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(review.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={MessageSquareQuote} text="Reviews from your patients will show up here." />
          )}
        </Panel>
      </div>
    </div>
  )
}

// ================================================================== patient

export const PatientDashboardContent = ({ greeting, dateLabel, name }: Props) => {
  const { data: response, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["dashboard-stats", "patient"],
    queryFn: () => getMyStats<IPatientDashboardData>(),
    staleTime: 30_000,
  })
  const data = response?.data

  if (isLoading) return <DashboardSkeleton />
  if (error || !data) return <QueryError onRetry={() => void refetch()} retrying={isFetching} />

  const [nextVisit, ...laterVisits] = data.upcomingAppointments

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardGreeting
        greeting={greeting}
        name={name?.split(" ")[0]}
        dateLabel={dateLabel}
        subtitle={
          nextVisit
            ? `Your next visit is ${formatClinicDate(nextVisit.expectedTime)} at ${formatClinicTime(nextVisit.expectedTime)}.`
            : "No upcoming visits. Book a serial whenever you need one."
        }
        action={
          <Button asChild>
            <Link href="/dashboard/book-appointments">
              <CalendarPlus className="h-4 w-4" /> Book a doctor
            </Link>
          </Button>
        }
      />

      {data.unpaidCount > 0 && (
        <Link
          href="/dashboard/my-appointments"
          className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition-colors hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-900 dark:hover:bg-amber-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
          <span className="flex-1">
            <span className="font-semibold">{data.unpaidCount} appointment{data.unpaidCount === 1 ? "" : "s"}</span> waiting for payment.
          </span>
          <span className="hidden font-medium sm:inline">Pay now</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
      )}

      <KpiGrid>
        <Kpi icon={CalendarCheck2} label="Upcoming visits" value={data.upcomingCount} tone="teal" href="/dashboard/my-appointments" />
        <Kpi icon={Ticket} label="All appointments" value={data.appointmentCount} tone="cyan" href="/dashboard/my-appointments" />
        <Kpi icon={FileText} label="Prescriptions" value={data.prescriptionCount} tone="violet" href="/dashboard/my-prescriptions" />
        <Kpi icon={Star} label="Reviews given" value={data.reviewCount} tone="amber" href="/dashboard/my-reviews" />
      </KpiGrid>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Panel
          title="Upcoming visits"
          action={data.upcomingCount ? { href: "/dashboard/my-appointments", label: "All" } : undefined}
          className="lg:col-span-2"
        >
          {nextVisit ? (
            <div className="space-y-4">
              {/* next visit as a ticket */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-600 to-teal-700 text-white">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                  <div className="flex items-center gap-4 sm:border-r sm:border-dashed sm:border-white/30 sm:pr-6">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-teal-100">Serial</p>
                      <p className="font-mono text-5xl font-bold leading-none">#{nextVisit.tokenNumber ?? "—"}</p>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="flex items-center gap-2 truncate font-semibold">
                      <Stethoscope className="h-4 w-4 shrink-0 text-teal-200" />
                      <span className="truncate">{nextVisit.doctor?.name ?? "Your doctor"}</span>
                    </p>
                    {nextVisit.doctor?.designation && <p className="truncate text-sm text-teal-100">{nextVisit.doctor.designation}</p>}
                    <p className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 shrink-0 text-teal-200" />
                      {formatClinicDate(nextVisit.expectedTime)} · expected {formatClinicTime(nextVisit.expectedTime)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                    <span className="rounded-full bg-white px-0.5">
                      <PaymentStatusBadge status={nextVisit.paymentStatus} />
                    </span>
                    <Button asChild size="sm" variant="secondary" className="ml-auto bg-white text-teal-800 hover:bg-teal-50 sm:ml-0">
                      <Link href="/dashboard/my-appointments">Details</Link>
                    </Button>
                  </div>
                </div>
                <p className="border-t border-dashed border-white/25 bg-black/10 px-5 py-2.5 text-xs text-teal-50 sm:px-6">
                  Arrive about 10 minutes before your expected time. Session {formatClinicTime(nextVisit.sessionStart)} – {formatClinicTime(nextVisit.sessionEnd)}.
                </p>
              </div>

              {laterVisits.length > 0 && (
                <ul className="divide-y">
                  {laterVisits.map((a) => (
                    <AppointmentRow key={a.id} appointment={a} show="doctor" />
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <EmptyState
              icon={CalendarCheck2}
              text="You have no upcoming visits. Pick a doctor and get a serial in about a minute."
              action={{ href: "/dashboard/book-appointments", label: "Book a doctor" }}
            />
          )}
        </Panel>

        <div className="grid min-w-0 content-start gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-1">
          <Panel title="Recent prescriptions" action={data.prescriptionCount ? { href: "/dashboard/my-prescriptions", label: "All" } : undefined}>
            {data.recentPrescriptions.length ? (
              <ul className="space-y-3">
                {data.recentPrescriptions.map((rx) => (
                  <li key={rx.id} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{rx.doctor?.name ?? "Doctor"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {formatDate(rx.createdAt)} · follow-up {formatDate(rx.followUpDate, "MMM dd")}
                      </p>
                    </div>
                    {rx.pdfUrl && (
                      <Button asChild variant="ghost" size="icon" className="shrink-0">
                        <a href={rx.pdfUrl} target="_blank" rel="noopener noreferrer" aria-label="Download prescription PDF">
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">Prescriptions from your visits appear here.</p>
            )}
          </Panel>

          <Panel title="Health record">
            {data.hasHealthData ? (
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <HeartPulse className="h-4 w-4" />
                </span>
                <p className="flex-1 text-sm text-muted-foreground">Your health data is shared with the doctors you visit.</p>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href="/dashboard/health-records">Update</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Add your blood group, height, weight and conditions so doctors have them before your visit.
                </p>
                <Button asChild size="sm" className="w-full">
                  <Link href="/dashboard/health-records">
                    <HeartPulse className="h-4 w-4" /> Add health data
                  </Link>
                </Button>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}
