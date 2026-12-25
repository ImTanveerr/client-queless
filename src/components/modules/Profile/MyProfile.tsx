"use client"

import { QueryError } from "@/components/shared/QueryStatus"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useNow } from "@/hooks/useNow"
import { getMe } from "@/services/profile.services"
import { useQuery } from "@tanstack/react-query"
import { BadgeCheck, CalendarCheck2, ClipboardList, FileText, FolderHeart, MapPin, Pencil, Star, Ticket, Users } from "lucide-react"
import { useState } from "react"
import {
  AccountCard,
  AdminAccessCard,
  AdminShortcutsCard,
  ChamberCard,
  HealthSummaryCard,
  NextPatientCard,
  NextVisitCard,
  ProfessionalCard,
  ProfileFields,
  ROLE_LABEL,
  StatTile,
  upcomingAppointments,
} from "./ProfileCards"
import ProfileDetailsForm from "./ProfileDetailsForm"
import ProfilePhotoEditor from "./ProfilePhotoEditor"

const GENDER_LABEL: Record<string, string> = { MALE: "Male", FEMALE: "Female", OTHER: "Other" }

const ProfileSkeleton = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading profile">
    <Skeleton className="h-56 rounded-3xl" />
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
    </div>
    <div className="grid gap-6 lg:grid-cols-3">
      <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  </div>
)

const MyProfile = () => {
  const [editing, setEditing] = useState(false)
  const now = useNow()
  const { data: response, isLoading, error, refetch, isFetching } = useQuery({ queryKey: ["me"], queryFn: getMe })
  const me = response?.data

  if (isLoading) return <ProfileSkeleton />
  if (error || !me) return <QueryError onRetry={() => void refetch()} retrying={isFetching} />

  const profile = me.patient ?? me.doctor ?? me.admin
  const name = profile?.name ?? me.name
  const photo = profile?.profilePhoto ?? me.image ?? undefined
  const isAdmin = me.role === "ADMIN" || me.role === "SUPER_ADMIN"
  const isDoctor = me.role === "DOCTOR"
  const isPatient = me.role === "PATIENT"

  const upcoming = upcomingAppointments(isPatient ? me.patient?.appointments : me.doctor?.appointments, now)
  const specialties = me.doctor?.specialties?.map((s) => s.specialty?.title).filter(Boolean) as string[] | undefined

  const subtitle = isDoctor
    ? [me.doctor?.designation, specialties?.join(", ")].filter(Boolean).join(" · ") || "Doctor"
    : ROLE_LABEL[me.role] ?? me.role

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ------------------------------------------------ header */}
      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_1px_2px_0_rgb(15_23_42/0.04)]">
        <div className="relative h-24 bg-gradient-to-r from-teal-100 via-cyan-50 to-teal-50 sm:h-36" aria-hidden="true">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(15_118_110/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(15_118_110/0.07)_1px,transparent_1px)] bg-[size:28px_28px]" />
        </div>
        <div className="flex flex-col gap-3 px-4 pb-5 sm:flex-row sm:items-start sm:gap-6 sm:px-8 sm:pb-6">
          <div className="-mt-12 shrink-0 sm:-mt-16">
            <ProfilePhotoEditor name={name} photoUrl={photo} />
          </div>
          <div className="min-w-0 flex-1 sm:pt-5">
            <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
              <span className="min-w-0 break-words">{name}</span>
              {me.emailVerified && <BadgeCheck className="h-5 w-5 shrink-0 text-teal-600" aria-label="Verified email" />}
            </h1>
            <p className="mt-0.5 text-muted-foreground">{subtitle}</p>
            {profile?.address && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{profile.address}</span>
              </p>
            )}
          </div>
          <Button className="w-full sm:mt-4 sm:w-auto" onClick={() => setEditing(true)} disabled={editing}>
            <Pencil className="h-4 w-4" /> Edit profile
          </Button>
        </div>
      </section>

      {/* ------------------------------------------------ stats */}
      {isPatient && me.patient && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatTile icon={CalendarCheck2} label="Upcoming visits" value={upcoming.length} />
          <StatTile icon={Ticket} label="All appointments" value={me.patient.appointments?.length ?? 0} />
          <StatTile icon={FileText} label="Prescriptions" value={me.patient.prescriptions?.length ?? 0} />
          <StatTile icon={FolderHeart} label="Medical reports" value={me.patient.medicalReports?.length ?? 0} />
        </div>
      )}
      {isDoctor && me.doctor && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatTile icon={Users} label="Upcoming patients" value={upcoming.length} />
          <StatTile icon={Ticket} label="All appointments" value={me.doctor.appointments?.length ?? 0} />
          <StatTile icon={ClipboardList} label="Prescriptions" value={me.doctor.prescriptions?.length ?? 0} />
          <StatTile
            icon={Star}
            label="Rating"
            value={me.doctor.averageRating ? me.doctor.averageRating.toFixed(1) : "New"}
            hint={`${me.doctor.reviews?.length ?? 0} review(s) · ${me.doctor.experience ?? 0} yrs exp.`}
          />
        </div>
      )}

      {/* ------------------------------------------------ main grid */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-2">
          <Card className="gap-4">
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="space-y-1.5">
                <CardTitle className="text-base">Personal details</CardTitle>
                <CardDescription>
                  {isPatient ? "Keep these up to date so doctors can reach you." : "Your name and how to reach you."}
                </CardDescription>
              </div>
              {!editing && (
                <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
              )}
            </CardHeader>
            {editing ? (
              <ProfileDetailsForm
                initial={{ name, contactNumber: profile?.contactNumber, address: profile?.address }}
                showAddress={!isAdmin}
                onDone={() => setEditing(false)}
                gender={
                  isPatient
                    ? { value: me.patient?.patientHealthData?.gender ?? null, hasHealthRecord: Boolean(me.patient?.patientHealthData) }
                    : undefined
                }
              />
            ) : (
              <CardContent>
                <ProfileFields
                  fields={[
                    { label: "Full name", value: name },
                    ...(isPatient ? [{ label: "Gender", value: GENDER_LABEL[me.patient?.patientHealthData?.gender ?? ""] }] : []),
                    { label: "Contact number", value: profile?.contactNumber },
                    { label: "Email", value: me.email, wide: isAdmin },
                    ...(!isAdmin ? [{ label: "Address", value: profile?.address, wide: isPatient }] : []),
                  ]}
                />
              </CardContent>
            )}
          </Card>

          {isPatient && <HealthSummaryCard me={me} />}
          {isDoctor && <ProfessionalCard me={me} />}
          {isAdmin && <AdminAccessCard role={me.role as "SUPER_ADMIN" | "ADMIN"} />}
        </div>

        <div className="grid min-w-0 content-start gap-6 md:grid-cols-2 lg:grid-cols-1">
          {isPatient && <NextVisitCard appointment={upcoming[0]} />}
          {isDoctor && <NextPatientCard appointment={upcoming[0]} />}
          {isDoctor && <ChamberCard me={me} />}
          {/* doctors have 3 side cards: let the last one fill the row on 2-column tablets */}
          <AccountCard me={me} className={isDoctor ? "md:col-span-2 lg:col-span-1" : undefined} />
          {isAdmin && <AdminShortcutsCard />}
        </div>
      </div>
    </div>
  )
}

export default MyProfile
