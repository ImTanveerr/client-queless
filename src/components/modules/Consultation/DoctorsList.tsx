"use client"

import { formatCurrency } from "@/lib/format"
import { cn } from "@/lib/utils"
import { MapPin, Star } from "lucide-react"

import DataTableFilters, {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/shared/table/DataTableFilters"
import DataTableSearch from "@/components/shared/table/DataTableSearch"
import BookAppointmentModal from "@/components/modules/Patient/Appointments/BookAppointmentModal"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useHydrated } from "@/hooks/useHydrated"
import { useServerManagedDataTable } from "@/hooks/useServerManagedDataTable"
import {
  serverManagedFilter,
  useServerManagedDataTableFilters,
} from "@/hooks/useServerManagedDataTableFilters"
import { useServerManagedDataTableSearch } from "@/hooks/useServerManagedDataTableSearch"
import { getAllSpecialties, getDoctors } from "@/services/doctor.services"
import { type IDoctor } from "@/types/doctor.types"
import { type ISpecialty } from "@/types/specialty.types"
import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useMemo } from "react"

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 12
const SPECIALTIES_FILTER_KEY = "specialties.specialty.title"
const APPOINTMENT_FEE_FILTER_KEY = "appointmentFee"
const CONSULTATION_ALLOWED_QUERY_KEYS = new Set([
  "page",
  "limit",
  "sortBy",
  "sortOrder",
  "searchTerm",
  "gender",
  SPECIALTIES_FILTER_KEY,
  `${APPOINTMENT_FEE_FILTER_KEY}[gte]`,
  `${APPOINTMENT_FEE_FILTER_KEY}[lte]`,
])

const CONSULTATION_FILTER_DEFINITIONS = [
  serverManagedFilter.single("gender"),
  serverManagedFilter.multi(SPECIALTIES_FILTER_KEY),
  serverManagedFilter.range(APPOINTMENT_FEE_FILTER_KEY),
]

const getSanitizedConsultationQueryString = (queryString: string) => {
  const currentParams = new URLSearchParams(queryString)
  const sanitizedParams = new URLSearchParams()

  currentParams.forEach((value, key) => {
    if (!CONSULTATION_ALLOWED_QUERY_KEYS.has(key)) {
      return
    }

    const normalizedValue = value.trim()
    if (!normalizedValue) {
      return
    }

    if (key === SPECIALTIES_FILTER_KEY) {
      sanitizedParams.append(key, normalizedValue)
      return
    }

    sanitizedParams.set(key, normalizedValue)
  })

  return sanitizedParams.toString()
}

const getDoctorInitials = (name: string) => {
  const parts = name.trim().split(/\s+/)
  const initials = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "")
  return initials.join("") || "DR"
}

const Pagination = ({
  currentPage,
  totalPages,
  isLoading,
  onPageChange,
}: {
  currentPage: number
  totalPages: number
  isLoading: boolean
  onPageChange: (page: number) => void
}) => {
  if (totalPages <= 1) {
    return null
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={isLoading || currentPage <= 1}
      >
        Prev
      </Button>

      {pageNumbers.map((page) => (
        <Button
          key={page}
          type="button"
          variant={page === currentPage ? "default" : "outline"}
          onClick={() => onPageChange(page)}
          disabled={isLoading}
        >
          {page}
        </Button>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={isLoading || currentPage >= totalPages}
      >
        Next
      </Button>
    </div>
  )
}

const DoctorsList = ({
  initialQueryString,
  isAuthenticated,
  viewerRole,
}: {
  initialQueryString: string
  isAuthenticated: boolean
  viewerRole?: string | null
}) => {
  const searchParams = useSearchParams()

  const {
    queryStringFromUrl,
    optimisticSortingState,
    optimisticPaginationState,
    isRouteRefreshPending,
    updateParams,
    handleSortingChange,
    handlePaginationChange,
  } = useServerManagedDataTable({
    searchParams,
    defaultPage: DEFAULT_PAGE,
    defaultLimit: DEFAULT_LIMIT,
  })

  const queryString = useMemo(() => {
    return getSanitizedConsultationQueryString(queryStringFromUrl || initialQueryString)
  }, [initialQueryString, queryStringFromUrl])

  const {
    searchTermFromUrl,
    handleDebouncedSearchChange,
  } = useServerManagedDataTableSearch({
    searchParams,
    updateParams,
  })

  const {
    filterValues,
    handleFilterChange,
    clearAllFilters,
  } = useServerManagedDataTableFilters({
    searchParams,
    definitions: CONSULTATION_FILTER_DEFINITIONS,
    updateParams,
  })

  const { data: doctorsResponse, isLoading, isFetching } = useQuery({
    queryKey: ["doctors", queryString],
    queryFn: () => getDoctors(queryString),
  })

  const { data: specialtiesResponse } = useQuery({
    queryKey: ["specialties"],
    queryFn: getAllSpecialties,
    staleTime: 1000 * 60 * 60 * 6,
    gcTime: 1000 * 60 * 60 * 24,
  })

  const doctors = doctorsResponse?.data ?? []
  const meta = doctorsResponse?.meta
  const specialties = useMemo(() => specialtiesResponse?.data ?? [], [specialtiesResponse?.data])

  const filterConfigs = useMemo<DataTableFilterConfig[]>(() => {
    return [
      {
        id: "gender",
        label: "Gender",
        type: "single-select",
        options: [
          { label: "Male", value: "MALE" },
          { label: "Female", value: "FEMALE" },
          { label: "Other", value: "OTHER" },
        ],
      },
      {
        id: SPECIALTIES_FILTER_KEY,
        label: "Specialties",
        type: "multi-select",
        options: specialties.map((specialty: ISpecialty) => ({
          label: specialty.title,
          value: specialty.title,
        })),
      },
      {
        id: APPOINTMENT_FEE_FILTER_KEY,
        label: "Fee Range",
        type: "range",
      },
    ]
  }, [specialties])

  const filterValuesForControls = useMemo<DataTableFilterValues>(() => {
    return {
      gender: filterValues.gender,
      [SPECIALTIES_FILTER_KEY]: filterValues[SPECIALTIES_FILTER_KEY],
      [APPOINTMENT_FEE_FILTER_KEY]: filterValues[APPOINTMENT_FEE_FILTER_KEY],
    }
  }, [filterValues])

  // If the server couldn't prefetch the doctors (e.g. the API was restarting), the browser starts
  // fetching on its first render while the server HTML was rendered idle. Only show the busy
  // state after hydration so both renders match.
  const hydrated = useHydrated()
  const isBusy = hydrated && (isLoading || isFetching || isRouteRefreshPending)

  const total = meta?.total ?? doctors.length

  return (
    <section className="mx-auto max-w-7xl space-y-8 px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-teal-700 to-slate-900 px-6 py-10 text-white sm:px-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-teal-300/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-cyan-300/10 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-200">Find a doctor</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Consult with trusted specialists</h1>
          <p className="text-sm text-teal-50/85 sm:text-base">
            Compare experience, fees and ratings, pick an open slot, and get your visit token instantly — no waiting room.
          </p>
        </div>
      </div>

      {/* Search / filter / sort toolbar */}
      <div className="sticky top-16 z-20 -mx-1 rounded-2xl border border-border/70 bg-background/85 p-3 shadow-sm backdrop-blur-lg sm:p-4">
        <div className="flex flex-wrap items-start gap-3">
          <DataTableSearch
            key={searchTermFromUrl}
            initialValue={searchTermFromUrl}
            placeholder="Search by name, specialty or hospital..."
            debounceMs={500}
            onDebouncedChange={handleDebouncedSearchChange}
            isLoading={isBusy}
          />

          <DataTableFilters
            filters={filterConfigs}
            values={filterValuesForControls}
            onFilterChange={handleFilterChange}
            onClearAll={clearAllFilters}
            isLoading={isBusy}
          />

          <div className="ml-auto flex items-center gap-2">
            <Select
              value={optimisticSortingState[0]?.id ? `${optimisticSortingState[0]?.id}:${optimisticSortingState[0]?.desc ? "desc" : "asc"}` : "default"}
              onValueChange={(value) => {
                if (value === "default") {
                  handleSortingChange([])
                  return
                }

                const [sortBy, sortOrder] = value.split(":")
                handleSortingChange([{ id: sortBy, desc: sortOrder === "desc" }])
              }}
            >
              <SelectTrigger className="w-52" disabled={isBusy} aria-label="Sort doctors">
                <SelectValue placeholder="Sort doctors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Recommended</SelectItem>
                <SelectItem value="averageRating:desc">Top rated</SelectItem>
                <SelectItem value="appointmentFee:asc">Lowest fee</SelectItem>
                <SelectItem value="experience:desc">Most experienced</SelectItem>
                <SelectItem value="createdAt:desc">Newest</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p aria-live="polite">{isBusy && !doctors.length ? "Loading doctors…" : `${total} doctor${total === 1 ? "" : "s"} available`}</p>
      </div>

      {isBusy && doctors.length === 0 && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      )}

      {!isBusy && doctors.length === 0 && (
        <div className="rounded-2xl border border-dashed p-12 text-center">
          <p className="font-medium">No doctors match your search</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different name or clear the filters.</p>
          <Button variant="outline" className="mt-4" onClick={clearAllFilters}>Clear filters</Button>
        </div>
      )}

      {doctors.length > 0 && (
        <>
          <div className={cn("grid gap-5 sm:grid-cols-2 xl:grid-cols-3 transition-opacity", isBusy && "opacity-60")}>
            {doctors.map((doctor: IDoctor) => {
              const specialtiesList = doctor.specialties?.map((item) => item.specialty.title) ?? []
              const rating = Number(doctor.averageRating) || 0

              return (
                <article
                  key={String(doctor.id)}
                  className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_2px_0_rgb(15_23_42/0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
                >
                  <div className="flex items-start gap-4">
                    <Avatar className="size-16 rounded-2xl">
                      <AvatarImage src={doctor.profilePhoto} alt="" className="object-cover" />
                      <AvatarFallback className="rounded-2xl bg-primary/10 text-lg font-semibold text-primary">
                        {getDoctorInitials(doctor.name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <h2 className="truncate text-base font-semibold">
                        <Link href={`/consultation/doctor/${doctor.id}`} className="hover:text-primary">
                          {doctor.name}
                        </Link>
                      </h2>
                      <p className="truncate text-sm text-muted-foreground">{doctor.designation || "Doctor"}</p>
                      <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <MapPin className="size-3 shrink-0" />
                        {doctor.currentWorkingPlace || "—"}
                      </p>
                    </div>

                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                      <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      {rating > 0 ? rating.toFixed(1) : "New"}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {specialtiesList.length > 0 ? (
                      specialtiesList.slice(0, 3).map((title) => (
                        <Badge key={`${doctor.id}-${title}`} variant="secondary" className="font-normal">
                          {title}
                        </Badge>
                      ))
                    ) : (
                      <Badge variant="outline" className="font-normal">General</Badge>
                    )}
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-muted/50 p-3 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">Experience</dt>
                      <dd className="font-semibold">{doctor.experience ?? 0} {(doctor.experience ?? 0) === 1 ? "yr" : "yrs"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Consultation fee</dt>
                      <dd className="font-semibold">{formatCurrency(doctor.appointmentFee)}</dd>
                    </div>
                  </dl>

                  <div className="mt-auto grid gap-2 pt-5 sm:grid-cols-2">
                    <Button asChild variant="outline" className="w-full">
                      <Link href={`/consultation/doctor/${doctor.id}`}>View profile</Link>
                    </Button>
                    <BookAppointmentModal
                      doctorId={String(doctor.id)}
                      doctorName={doctor.name}
                      isAuthenticated={isAuthenticated}
                      viewerRole={viewerRole}
                      triggerClassName="w-full"
                      fullWidth
                    />
                  </div>
                </article>
              )
            })}
          </div>

          {(meta?.totalPages ?? 1) > 1 && (
            <Pagination
              currentPage={optimisticPaginationState.pageIndex + 1}
              totalPages={meta?.totalPages ?? 1}
              isLoading={isBusy}
              onPageChange={(page) => {
                handlePaginationChange({
                  pageIndex: page - 1,
                  pageSize: optimisticPaginationState.pageSize,
                })
              }}
            />
          )}
        </>
      )}
    </section>
  )
}

export default DoctorsList