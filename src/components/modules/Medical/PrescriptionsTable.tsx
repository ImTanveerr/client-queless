"use client"

import PrescriptionFormDialog from "@/components/modules/Appointments/PrescriptionFormDialog"
import PrescriptionItems, { prescriptionSummary } from "@/components/modules/Medical/PrescriptionItems"
import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import DataTable from "@/components/shared/table/DataTable"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useClientDataTable } from "@/hooks/useClientDataTable"
import { useRowActionModalState } from "@/hooks/useRowActionModalState"
import { formatDate } from "@/lib/format"
import { deletePrescriptionAction, getAllPrescriptions, getMyPrescriptions } from "@/services/medical.services"
import { type IPrescription } from "@/types/medical.types"
import { useQuery } from "@tanstack/react-query"
import { type ColumnDef } from "@tanstack/react-table"
import { FileDown } from "lucide-react"
import { useCallback, useMemo } from "react"

type Mode = "admin" | "doctor" | "patient"

const COPY: Record<Mode, { title: string; description: string }> = {
  admin: { title: "Prescriptions", description: "All prescriptions issued on the platform." },
  doctor: {
    title: "Prescriptions",
    description: "Prescriptions you've written. To write a new one, complete an appointment and click Prescribe.",
  },
  patient: { title: "My Prescriptions", description: "Prescriptions from your doctors. Download the PDF any time." },
}

/** Opens the PDF in a new tab through the app (Cloudinary links need a fresh signed URL). */
const PdfLink = ({ id, url }: { id?: string; url?: string | null }) =>
  id && url ? (
    <Button asChild variant="outline" size="sm">
      <a href={`/api/prescriptions/${id}`} target="_blank" rel="noopener noreferrer">
        <FileDown className="h-4 w-4" />
        PDF
      </a>
    </Button>
  ) : (
    <span className="text-xs text-muted-foreground">Not available</span>
  )

const PrescriptionsTable = ({ mode }: { mode: Mode }) => {
  const { data: response, isLoading, isFetching, error } = useQuery({
    queryKey: ["prescriptions", mode === "admin" ? "all" : "mine"],
    queryFn: mode === "admin" ? getAllPrescriptions : getMyPrescriptions,
  })

  const isDoctor = mode === "doctor"
  const {
    viewingItem,
    editingItem,
    deletingItem,
    isViewDialogOpen,
    isEditModalOpen,
    isDeleteDialogOpen,
    onViewOpenChange,
    onEditOpenChange,
    onDeleteOpenChange,
    tableActions,
  } = useRowActionModalState<IPrescription>({ enableEdit: isDoctor, enableDelete: isDoctor })

  const prescriptions = useMemo(
    () => [...(response?.data ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [response],
  )
  const getSearchText = useCallback(
    (p: IPrescription) =>
      [p.patient?.name, p.doctor?.name, p.instructions, ...(p.medicines ?? []).map((m) => m.name), ...(p.tests ?? []).map((t) => t.name)]
        .filter(Boolean)
        .join(" "),
    [],
  )
  const table = useClientDataTable({ data: prescriptions, getSearchText })

  const columns = useMemo<ColumnDef<IPrescription>[]>(() => {
    const cols: ColumnDef<IPrescription>[] = []
    if (mode !== "doctor") {
      cols.push({
        id: "doctor",
        header: "Doctor",
        cell: ({ row }) => <span className="text-sm font-medium">{row.original.doctor?.name ?? "Unknown"}</span>,
      })
    }
    if (mode !== "patient") {
      cols.push({
        id: "patient",
        header: "Patient",
        cell: ({ row }) => <span className="text-sm font-medium">{row.original.patient?.name ?? "Unknown"}</span>,
      })
    }
    cols.push(
      {
        id: "items",
        header: "Prescribed",
        meta: { card: "wide" },
        cell: ({ row }) => <p className="max-w-xs truncate text-sm text-muted-foreground">{prescriptionSummary(row.original)}</p>,
      },
      { id: "issued", header: "Issued", cell: ({ row }) => <span className="text-sm">{formatDate(row.original.createdAt)}</span> },
      { id: "followUp", header: "Follow-up", cell: ({ row }) => <span className="text-sm">{formatDate(row.original.followUpDate)}</span> },
      { id: "pdf", header: "File", cell: ({ row }) => <PdfLink id={row.original.id} url={row.original.pdfUrl} /> },
    )
    return cols
  }, [mode])

  return (
    <div>
      <PageHeader title={COPY[mode].title} description={COPY[mode].description} />

      {error ? (
        <QueryError />
      ) : (
        <DataTable
          data={table.rows}
          columns={columns}
          isLoading={isLoading || isFetching}
          emptyMessage="No prescriptions yet."
          pagination={table.pagination}
          meta={table.meta}
          search={{ ...table.search, placeholder: "Search prescriptions..." }}
          actions={tableActions}
        />
      )}

      <Dialog open={isViewDialogOpen} onOpenChange={onViewOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Prescription</DialogTitle>
            <DialogDescription>
              Issued {formatDate(viewingItem?.createdAt)} by {viewingItem?.doctor?.name ?? "the doctor"} for{" "}
              {viewingItem?.patient?.name ?? "the patient"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {viewingItem && <PrescriptionItems prescription={viewingItem} />}
            <div className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="text-muted-foreground">Follow-up:</span> {formatDate(viewingItem?.followUpDate)}
              </span>
              <PdfLink id={viewingItem?.id} url={viewingItem?.pdfUrl} />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {isDoctor && (
        <>
          <PrescriptionFormDialog open={isEditModalOpen} onOpenChange={onEditOpenChange} prescription={editingItem} />
          <ConfirmActionDialog
            open={isDeleteDialogOpen}
            onOpenChange={onDeleteOpenChange}
            title="Delete prescription"
            description={<>Delete the prescription for <strong>{deletingItem?.patient?.name ?? "this patient"}</strong>? This cannot be undone.</>}
            confirmLabel="Delete"
            pendingLabel="Deleting..."
            destructive
            action={() => deletePrescriptionAction(deletingItem!.id)}
            invalidateKeys={[["prescriptions"]]}
            successMessage="Prescription deleted"
          />
        </>
      )}
    </div>
  )
}

export default PrescriptionsTable
