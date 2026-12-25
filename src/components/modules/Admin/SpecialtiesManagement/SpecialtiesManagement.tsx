"use client"

import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate } from "@/lib/format"
import { getDoctors } from "@/services/doctor.services"
import { deleteSpecialtyAction, getSpecialties } from "@/services/specialty.services"
import { type ISpecialty } from "@/types/specialty.types"
import { useQuery } from "@tanstack/react-query"
import { Search, Stethoscope, Trash2 } from "lucide-react"
import { useMemo, useState } from "react"
import CreateSpecialtyDialog from "./CreateSpecialtyDialog"

const initialsOf = (title: string) =>
  title
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase())
    .join("")
    .slice(0, 2)

const SpecialtiesManagement = () => {
  const [search, setSearch] = useState("")
  const [deleting, setDeleting] = useState<ISpecialty | null>(null)

  const { data: response, isLoading, error } = useQuery({
    queryKey: ["specialties"],
    queryFn: getSpecialties,
  })

  // Used only to show how many doctors have each specialty; the page works without it.
  const { data: doctorsResponse } = useQuery({
    queryKey: ["doctors", "specialty-counts"],
    queryFn: () => getDoctors("include=specialties&limit=1000"),
  })

  const doctorCountBySpecialty = useMemo(() => {
    const counts = new Map<string, number>()
    for (const doctor of doctorsResponse?.data ?? []) {
      for (const link of doctor.specialties ?? []) {
        counts.set(link.specialtyId, (counts.get(link.specialtyId) ?? 0) + 1)
      }
    }
    return counts
  }, [doctorsResponse])
  const hasCounts = !!doctorsResponse?.data

  const specialties = useMemo(() => {
    const term = search.trim().toLowerCase()
    const all = [...(response?.data ?? [])].sort((a, b) => a.title.localeCompare(b.title))
    if (!term) return all
    return all.filter((s) => `${s.title} ${s.description ?? ""}`.toLowerCase().includes(term))
  }, [response, search])

  const allTitles = useMemo(() => (response?.data ?? []).map((s) => s.title), [response])
  const deletingDoctorCount = deleting ? (doctorCountBySpecialty.get(deleting.id) ?? 0) : 0

  return (
    <div>
      <PageHeader
        title="Specialties"
        description="Medical specialties that doctors can be assigned to. Patients use them to find the right doctor."
        action={<CreateSpecialtyDialog existingTitles={allTitles} />}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search specialties..."
            className="pl-9"
            aria-label="Search specialties"
          />
        </div>
        {response?.data && (
          <p className="text-sm text-muted-foreground">
            {specialties.length} of {response.data.length} specialties
          </p>
        )}
      </div>

      {error && <QueryError />}

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-36 rounded-xl" />
          ))}
        </div>
      )}

      {!isLoading && !error && specialties.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Stethoscope className="h-10 w-10 text-muted-foreground" />
            <div>
              <p className="font-medium">{search ? "No specialties match your search" : "No specialties yet"}</p>
              <p className="text-sm text-muted-foreground">
                {search ? "Try a different term." : "Add your first specialty so you can assign it to doctors."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {specialties.map((specialty) => {
          const doctorCount = doctorCountBySpecialty.get(specialty.id) ?? 0
          return (
            <Card key={specialty.id} className="gap-3 transition-shadow hover:shadow-md">
              <CardHeader className="flex flex-row items-start gap-3">
                <Avatar className="h-12 w-12 rounded-lg">
                  {specialty.icon && <AvatarImage src={specialty.icon} alt="" className="object-cover" />}
                  <AvatarFallback className="rounded-lg bg-primary/10 font-semibold text-primary">
                    {initialsOf(specialty.title)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 space-y-1">
                  <CardTitle className="truncate text-base">{specialty.title}</CardTitle>
                  {hasCounts && (
                    <Badge variant="secondary">
                      {doctorCount} doctor{doctorCount === 1 ? "" : "s"}
                    </Badge>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => setDeleting(specialty)}
                  aria-label={`Delete ${specialty.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {specialty.description || "No description."}
                </p>
                {specialty.createdAt && (
                  <p className="text-xs text-muted-foreground">Added {formatDate(specialty.createdAt)}</p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <ConfirmActionDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete specialty"
        description={
          <>
            Permanently delete <strong>{deleting?.title}</strong>?
            {deletingDoctorCount > 0 && (
              <>
                {" "}It is assigned to <strong>{deletingDoctorCount} doctor{deletingDoctorCount === 1 ? "" : "s"}</strong>, who will lose it.
              </>
            )}{" "}
            This cannot be undone.
          </>
        }
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        destructive
        action={() => deleteSpecialtyAction(deleting!.id)}
        invalidateKeys={[["specialties"], ["doctors"]]}
        successMessage="Specialty deleted"
      />
    </div>
  )
}

export default SpecialtiesManagement
