"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ChamberHours } from "@/components/shared/ChamberHours"
import { formatCurrency } from "@/lib/format"
import { cn } from "@/lib/utils"
import { type IDoctor } from "@/types/doctor.types"
import { type ISpecialty } from "@/types/specialty.types"
import { ArrowRight, ArrowUpRight, BadgeCheck, Briefcase, MapPin, Search, Star } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"

const initials = (name: string) =>
  name.split(" ").map((part) => part.charAt(0).toUpperCase()).join("").slice(0, 2)

const specialtyUrl = (title: string) =>
  `/consultation?${new URLSearchParams({ "specialties.specialty.title": title }).toString()}`

const DoctorCard = ({ doctor }: { doctor: IDoctor }) => {
  const rating = Number(doctor.averageRating) || 0
  const specialties = doctor.specialties?.map((link) => link.specialty.title) ?? []
  const slots = doctor.availabilities ?? []
  const experience = doctor.experience ?? 0

  return (
    <Link
      href={`/consultation/doctor/${doctor.id}`}
      className="group flex h-full flex-col rounded-[1.75rem] bg-white p-6 ring-1 ring-slate-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-slate-900/10 hover:ring-teal-400"
    >
      {/* identity */}
      <div className="flex items-start gap-4">
        <Avatar className="h-16 w-16 shrink-0 rounded-2xl">
          <AvatarImage src={doctor.profilePhoto || undefined} alt="" className="object-cover" />
          <AvatarFallback className="rounded-2xl bg-teal-100 text-lg font-semibold text-teal-700">
            {initials(doctor.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold leading-snug text-slate-900 line-clamp-2 group-hover:text-teal-700">
            {doctor.name}
            <BadgeCheck className="ml-1.5 inline h-4 w-4 -translate-y-0.5 text-teal-600" aria-label="Registered doctor" />
          </h3>
          <div className="mt-1 flex items-center gap-2">
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {rating > 0 ? rating.toFixed(1) : "New"}
            </span>
            <p className="truncate text-sm text-slate-500">{doctor.designation}</p>
          </div>
          {specialties.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {specialties.slice(0, 2).map((title) => (
                <span key={title} className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700">{title}</span>
              ))}
              {specialties.length > 2 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">+{specialties.length - 2}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {doctor.currentWorkingPlace && (
        <p className="mt-4 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate">{doctor.currentWorkingPlace}</span>
        </p>
      )}

      {/* chamber schedule */}
      <div className="mt-5 rounded-2xl bg-slate-50 p-4">
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-500">Chamber hours</p>
        {slots.length > 0 ? (
          <ChamberHours slots={slots} maxRows={2} />
        ) : (
          <p className="text-sm text-slate-500">Hours not published yet</p>
        )}
      </div>

      {/* footer */}
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
        <div>
          <p className="text-xl font-bold text-slate-900">{formatCurrency(doctor.appointmentFee)}</p>
          <p className="flex items-center gap-1 whitespace-nowrap text-xs text-slate-500">
            <Briefcase className="h-3 w-3" />
            {experience} {experience === 1 ? "year" : "years"} experience
          </p>
        </div>
        <span
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
            slots.length > 0
              ? "bg-teal-700 text-white group-hover:bg-teal-800"
              : "bg-slate-100 text-slate-700 group-hover:bg-slate-200",
          )}
        >
          {slots.length > 0 ? "Book a serial" : "View profile"}
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  )
}

interface DoctorsShowcaseProps {
  specialties: ISpecialty[]
  doctors: IDoctor[]
  doctorCount: number
}

const DoctorsShowcase = ({ specialties, doctors, doctorCount }: DoctorsShowcaseProps) => {
  const [filter, setFilter] = useState<string | null>(null)

  // Chips only for specialties the shown doctors actually have, so a chip never leads nowhere.
  const chips = useMemo(() => {
    const present = new Set(doctors.flatMap((d) => d.specialties?.map((link) => link.specialty.title) ?? []))
    return specialties.filter((s) => present.has(s.title))
  }, [doctors, specialties])

  const shown = useMemo(
    () => (filter ? doctors.filter((d) => d.specialties?.some((link) => link.specialty.title === filter)) : doctors),
    [doctors, filter],
  )

  if (doctors.length === 0) return null

  const browseAllHref = filter ? specialtyUrl(filter) : "/consultation"

  return (
    <section className="bg-teal-50/60 px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-labelledby="doctors-heading">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Find your doctor</p>
            <h2 id="doctors-heading" className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Know when they sit.
              <br />
              <span className="text-slate-500">Book your serial.</span>
            </h2>
          </div>
          <Link
            href="/consultation"
            className="group flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 ring-1 ring-slate-200 transition-colors hover:bg-teal-600 hover:text-white hover:ring-teal-600"
          >
            {doctorCount > doctors.length ? `All ${doctorCount} doctors` : "All doctors"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {chips.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by specialty">
            {[{ id: "all", title: null as string | null, icon: null as string | null | undefined }, ...chips.map((c) => ({ id: c.id, title: c.title, icon: c.icon }))].map((chip) => {
              const active = filter === chip.title
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilter(chip.title)}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center gap-2 rounded-full py-1.5 text-sm font-medium ring-1 transition-colors",
                    chip.icon ? "pl-1.5 pr-4" : "px-4",
                    active ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-slate-700 ring-slate-200 hover:ring-teal-400",
                  )}
                >
                  {chip.icon && (
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={chip.icon} alt="" className="object-cover" />
                      <AvatarFallback className="bg-teal-50 text-[10px] text-teal-700">{chip.title?.charAt(0)}</AvatarFallback>
                    </Avatar>
                  )}
                  {chip.title ?? "All specialties"}
                </button>
              )
            })}
          </div>
        )}

        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          {shown.map((doctor) => (
            <li key={doctor.id}>
              <DoctorCard doctor={doctor} />
            </li>
          ))}

          {/* Fills the last row and always offers a way to the full directory. */}
          <li>
            <Link
              href={browseAllHref}
              className="group flex h-full min-h-56 flex-col justify-between rounded-[1.75rem] border-2 border-dashed border-teal-200 bg-white/60 p-6 transition-colors hover:border-teal-400 hover:bg-white"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white">
                <Search className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xl font-semibold text-slate-900">
                  {filter ? `More in ${filter}` : "Looking for someone else?"}
                </p>
                <p className="mt-1 text-sm text-slate-500">Search every doctor and filter by fee, gender or specialty.</p>
                <span className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-teal-700">
                  Browse the directory <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  )
}

export default DoctorsShowcase
