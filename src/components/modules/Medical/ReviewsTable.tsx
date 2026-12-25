"use client"

import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import RatingStars from "@/components/shared/RatingStars"
import StatsCard from "@/components/shared/StatsCard"
import DataTable from "@/components/shared/table/DataTable"
import { Button } from "@/components/ui/button"
import { useClientDataTable } from "@/hooks/useClientDataTable"
import { useRowActionModalState } from "@/hooks/useRowActionModalState"
import { formatDate } from "@/lib/format"
import { getMyAppointments } from "@/services/appointment.services"
import { deleteReviewAction, getAllReviews, getMyReviews } from "@/services/medical.services"
import { type IReview } from "@/types/medical.types"
import { useQuery } from "@tanstack/react-query"
import { type ColumnDef } from "@tanstack/react-table"
import { PenLine } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import ReviewFormDialog from "./ReviewFormDialog"

type Mode = "admin" | "doctor" | "patient"

const COPY: Record<Mode, { title: string; description: string }> = {
  admin: { title: "Reviews", description: "Every review patients have left for doctors." },
  doctor: { title: "My Reviews", description: "What patients are saying about you." },
  patient: { title: "My Reviews", description: "Reviews you've written for your doctors." },
}

const ReviewsTable = ({ mode }: { mode: Mode }) => {
  const isPatient = mode === "patient"
  const [createOpen, setCreateOpen] = useState(false)

  const { data: response, isLoading, isFetching, error } = useQuery({
    queryKey: ["reviews", mode === "admin" ? "all" : "mine"],
    queryFn: mode === "admin" ? getAllReviews : getMyReviews,
  })

  // Patients: find paid appointments that don't have a review yet.
  const { data: appointmentsResponse } = useQuery({
    queryKey: ["appointments", "patient"],
    queryFn: getMyAppointments,
    enabled: isPatient,
  })

  const {
    editingItem,
    deletingItem,
    isEditModalOpen,
    isDeleteDialogOpen,
    onEditOpenChange,
    onDeleteOpenChange,
    tableActions,
  } = useRowActionModalState<IReview>({ enableView: false, enableEdit: isPatient, enableDelete: isPatient })

  const reviews = useMemo(
    () => [...(response?.data ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [response],
  )

  const reviewableAppointments = useMemo(() => {
    const reviewed = new Set(reviews.map((r) => r.appointmentId))
    return (appointmentsResponse?.data ?? []).filter((a) => a.paymentStatus === "PAID" && !reviewed.has(a.id))
  }, [appointmentsResponse, reviews])

  const averageRating = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0

  const getSearchText = useCallback(
    (r: IReview) => `${r.patient?.name ?? ""} ${r.doctor?.name ?? ""} ${r.comment ?? ""}`,
    [],
  )
  const table = useClientDataTable({ data: reviews, getSearchText })

  const columns = useMemo<ColumnDef<IReview>[]>(() => {
    const cols: ColumnDef<IReview>[] = []
    if (mode !== "doctor") {
      cols.push({ id: "doctor", header: "Doctor", cell: ({ row }) => <span className="text-sm font-medium">{row.original.doctor?.name ?? "Unknown"}</span> })
    }
    if (mode !== "patient") {
      cols.push({ id: "patient", header: "Patient", cell: ({ row }) => <span className="text-sm font-medium">{row.original.patient?.name ?? "Unknown"}</span> })
    }
    cols.push(
      {
        id: "rating",
        header: "Rating",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <RatingStars value={row.original.rating} />
            <span className="text-xs text-muted-foreground">{row.original.rating.toFixed(1)}</span>
          </div>
        ),
      },
      {
        id: "comment",
        header: "Comment",
        meta: { card: "wide" },
        cell: ({ row }) => <p className="max-w-sm whitespace-normal text-sm text-muted-foreground">{row.original.comment || "-"}</p>,
      },
      { id: "date", header: "Date", cell: ({ row }) => <span className="text-sm">{formatDate(row.original.createdAt)}</span> },
    )
    return cols
  }, [mode])

  return (
    <div className="space-y-6">
      <PageHeader
        title={COPY[mode].title}
        description={COPY[mode].description}
        action={
          isPatient && (
            <Button onClick={() => setCreateOpen(true)} disabled={reviewableAppointments.length === 0}>
              <PenLine className="h-4 w-4" />
              Write a review
            </Button>
          )
        }
      />

      {isPatient && reviewableAppointments.length === 0 && !isLoading && (
        <p className="-mt-3 text-sm text-muted-foreground">You can review a doctor after paying for an appointment.</p>
      )}

      {reviews.length > 0 && mode !== "patient" && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatsCard title="Total reviews" value={reviews.length} iconName="MessageSquare" />
          <StatsCard title="Average rating" value={`${averageRating.toFixed(1)} / 5`} iconName="Star" />
        </div>
      )}

      {error ? (
        <QueryError />
      ) : (
        <DataTable
          data={table.rows}
          columns={columns}
          isLoading={isLoading || isFetching}
          emptyMessage="No reviews yet."
          pagination={table.pagination}
          meta={table.meta}
          search={{ ...table.search, placeholder: "Search reviews..." }}
          actions={isPatient ? tableActions : undefined}
        />
      )}

      {isPatient && (
        <>
          <ReviewFormDialog open={createOpen} onOpenChange={setCreateOpen} reviewableAppointments={reviewableAppointments} />
          <ReviewFormDialog open={isEditModalOpen} onOpenChange={onEditOpenChange} review={editingItem} />
          <ConfirmActionDialog
            open={isDeleteDialogOpen}
            onOpenChange={onDeleteOpenChange}
            title="Delete review"
            description={<>Delete your review of <strong>{deletingItem?.doctor?.name ?? "this doctor"}</strong>?</>}
            confirmLabel="Delete"
            pendingLabel="Deleting..."
            destructive
            action={() => deleteReviewAction(deletingItem!.id)}
            invalidateKeys={[["reviews"], ["dashboard-stats"]]}
            successMessage="Review deleted"
          />
        </>
      )}
    </div>
  )
}

export default ReviewsTable
