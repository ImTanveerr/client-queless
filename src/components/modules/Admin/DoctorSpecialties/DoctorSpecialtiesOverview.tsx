"use client"

import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { getDoctors } from "@/services/doctor.services"
import { getSpecialties } from "@/services/specialty.services"
import { useQuery } from "@tanstack/react-query"
import { Search } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"

/**
 * Read-only view of which doctors have which specialties. Assignments are changed from the
 * doctor's edit form (Doctors page), which is how the backend models them.
 */
const DoctorSpecialtiesOverview = () => {
  const [search, setSearch] = useState("")

  const specialtiesQuery = useQuery({ queryKey: ["specialties"], queryFn: getSpecialties })
  const doctorsQuery = useQuery({
    queryKey: ["doctors", "specialty-counts"],
    queryFn: () => getDoctors("include=specialties&limit=1000"),
  })

  const groups = useMemo(() => {
    const doctors = doctorsQuery.data?.data ?? []
    const term = search.trim().toLowerCase()

    return [...(specialtiesQuery.data?.data ?? [])]
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((specialty) => ({
        specialty,
        doctors: doctors.filter((doctor) => doctor.specialties?.some((link) => link.specialtyId === specialty.id)),
      }))
      .filter(
        ({ specialty, doctors: list }) =>
          !term ||
          specialty.title.toLowerCase().includes(term) ||
          list.some((doctor) => doctor.name.toLowerCase().includes(term)),
      )
  }, [doctorsQuery.data, search, specialtiesQuery.data])

  const doctorsWithoutSpecialty = (doctorsQuery.data?.data ?? []).filter((doctor) => !doctor.specialties?.length)
  const isLoading = specialtiesQuery.isLoading || doctorsQuery.isLoading

  return (
    <div>
      <PageHeader
        title="Doctor Specialties"
        description="Which doctors cover each specialty. To change a doctor's specialties, edit the doctor."
        action={
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/dashboard/specialties-management">Manage specialties</Link>
            </Button>
            <Button asChild>
              <Link href="/admin/dashboard/doctors-management">Edit doctors</Link>
            </Button>
          </div>
        }
      />

      <div className="relative mb-4 w-full max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search specialty or doctor..."
          className="pl-9"
          aria-label="Search specialty or doctor"
        />
      </div>

      {(specialtiesQuery.error || doctorsQuery.error) && <QueryError />}

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-40 rounded-xl" />
          ))}
        </div>
      )}

      {!isLoading && doctorsWithoutSpecialty.length > 0 && !search && (
        <Card className="mb-4 border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40">
          <CardHeader>
            <CardTitle className="text-base">Doctors without a specialty</CardTitle>
            <CardDescription>Patients can&apos;t find these doctors by specialty.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {doctorsWithoutSpecialty.map((doctor) => (
              <Badge key={doctor.id} variant="outline">{doctor.name}</Badge>
            ))}
          </CardContent>
        </Card>
      )}

      {!isLoading && groups.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">No specialties found.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map(({ specialty, doctors }) => (
          <Card key={specialty.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-base">
                <span className="truncate">{specialty.title}</span>
                <Badge variant="secondary">{doctors.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {doctors.length === 0 ? (
                <p className="text-sm text-muted-foreground">No doctors assigned yet.</p>
              ) : (
                <ul className="space-y-2">
                  {doctors.map((doctor) => (
                    <li key={doctor.id} className="flex flex-col">
                      <span className="text-sm font-medium">{doctor.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {doctor.designation} · {doctor.currentWorkingPlace}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

export default DoctorSpecialtiesOverview
