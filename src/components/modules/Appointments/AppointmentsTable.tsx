"use client"

import { formatClinicDateTime } from "@/lib/clinicTime"
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/shared/cell/AppointmentStatusBadge"
import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import TokenBadge from "@/components/shared/cell/TokenBadge"
import DataTable from "@/components/shared/table/DataTable"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useClientDataTable } from "@/hooks/useClientDataTable"
import { changeAppointmentStatusAction, getAllAppointments, getMyAppointments } from "@/services/appointment.services"
import { getMyPrescriptions } from "@/services/medical.services"
import { type IAppointment } from "@/types/appointment.types"
import { useQuery } from "@tanstack/react-query"
import { type ColumnDef } from "@tanstack/react-table"
import { ChevronDown } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import PrescriptionFormDialog from "./PrescriptionFormDialog"

type Mode = "admin" | "doctor"

const STATUS_OPTIONS = ["SCHEDULED", "INPROGRESS", "COMPLETED", "CANCELED"] as const
const STATUS_LABEL: Record<string, string> = {
  SCHEDULED: "Scheduled",
  INPROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELED: "Canceled",
}

/** Transitions a doctor may make (per the backend's rules). Admins may set any status. */
const DOCTOR_TRANSITIONS: Record<string, string[]> = {
  SCHEDULED: ["INPROGRESS", "CANCELED"],
  INPROGRESS: ["COMPLETED"],
}

const AppointmentsTable = ({ mode }: { mode: Mode }) => {
  const isAdmin = mode === "admin"
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [dayFilter, setDayFilter] = useState<string>("")
  const [doctorFilter, setDoctorFilter] = useState<string>("ALL")
  const [pendingChange, setPendingChange] = useState<{ appointment: IAppointment; status: string } | null>(null)
  const [prescribeFor, setPrescribeFor] = useState<IAppointment | null>(null)

  const { data: response, isLoading, isFetching, error } = useQuery({
    queryKey: ["appointments", mode],
    queryFn: isAdmin ? getAllAppointments : getMyAppointments,
  })

  // Doctors: know which appointments already have a prescription.
  const { data: prescriptionsResponse } = useQuery({
    queryKey: ["prescriptions", "mine"],
    queryFn: getMyPrescriptions,
    enabled: !isAdmin,
  })
  const prescribedAppointmentIds = useMemo(
    () => new Set((prescriptionsResponse?.data ?? []).map((p) => p.appointmentId)),
    [prescriptionsResponse],
  )

  const appointments = useMemo(() => {
    const all = [...(response?.data ?? [])].sort(
      (a, b) =>
        new Date(b.expectedTime ?? b.createdAt ?? 0).getTime() -
        new Date(a.expectedTime ?? a.createdAt ?? 0).getTime(),
    )
    return all.filter(
      (a) =>
        (statusFilter === "ALL" || a.status === statusFilter) &&
        (!dayFilter || (a.tokenDate?.slice(0, 10) ?? "") === dayFilter) &&
        (doctorFilter === "ALL" || (a.doctorId ?? a.doctor?.id) === doctorFilter),
    )
  }, [response, statusFilter, dayFilter, doctorFilter])

  const doctorOptions = useMemo(() => {
    const seen = new Map<string, string>()
    for (const a of response?.data ?? []) {
      const id = a.doctorId ?? a.doctor?.id
      if (id && !seen.has(id)) seen.set(id, a.doctor?.name ?? "Doctor")
    }
    return [...seen.entries()].sort((x, y) => x[1].localeCompare(y[1]))
  }, [response])

  const getSearchText = useCallback(
    (a: IAppointment) => `${a.patient?.name ?? ""} ${a.patient?.email ?? ""} ${a.doctor?.name ?? ""} ${a.doctor?.email ?? ""} ${a.tokenCode ?? ""} #${a.tokenNumber ?? ""} ${a.id}`,
    [],
  )
  const table = useClientDataTable({ data: appointments, getSearchText })

  const columns = useMemo<ColumnDef<IAppointment>[]>(() => {
    const person = (name?: string, email?: string) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium">{name || "Unknown"}</span>
        <span className="text-xs text-muted-foreground">{email}</span>
      </div>
    )

    return [
      ...(isAdmin
        ? [{ id: "doctor", header: "Doctor", cell: ({ row }) => person(row.original.doctor?.name, row.original.doctor?.email) } as ColumnDef<IAppointment>]
        : []),
      { id: "patient", header: "Patient", cell: ({ row }) => person(row.original.patient?.name, row.original.patient?.email) },
      {
        id: "time",
        header: "Expected at",
        cell: ({ row }) => <span className="text-sm">{formatClinicDateTime(row.original.expectedTime)}</span>,
      },
      {
        id: "token",
        header: "Serial",
        cell: ({ row }) => <TokenBadge tokenNumber={row.original.tokenNumber} tokenCode={row.original.tokenCode} />,
      },
      { id: "status", header: "Status", cell: ({ row }) => <AppointmentStatusBadge status={row.original.status} /> },
      { id: "payment", header: "Payment", cell: ({ row }) => <PaymentStatusBadge status={row.original.paymentStatus} /> },
      {
        id: "manage",
        header: "Manage",
        meta: { card: "wide" },
        cell: ({ row }) => {
          const appointment = row.original
          const current = appointment.status ?? "SCHEDULED"
          // Completed and cancelled are final for everyone (enforced by the backend too).
          const isFinal = current === "COMPLETED" || current === "CANCELED"
          const options = isFinal
            ? []
            : isAdmin
              ? STATUS_OPTIONS.filter((s) => s !== current)
              : (DOCTOR_TRANSITIONS[current] ?? [])
          const canPrescribe = !isAdmin && current === "COMPLETED" && !prescribedAppointmentIds.has(appointment.id)
          const prescribed = !isAdmin && prescribedAppointmentIds.has(appointment.id)

          if (options.length === 0 && !canPrescribe) {
            return <span className="text-xs text-muted-foreground">{prescribed ? "Prescribed" : "No actions"}</span>
          }

          return (
            <div className="flex items-center gap-2">
              {options.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      Update status
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Move to</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {options.map((status) => (
                      <DropdownMenuItem
                        key={status}
                        onClick={() => setPendingChange({ appointment, status })}
                        className={status === "CANCELED" ? "text-destructive focus:text-destructive" : undefined}
                      >
                        {STATUS_LABEL[status]}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              {canPrescribe && (
                <Button size="sm" onClick={() => setPrescribeFor(appointment)}>
                  Prescribe
                </Button>
              )}
            </div>
          )
        },
      },
    ]
  }, [isAdmin, prescribedAppointmentIds])

  const counts = useMemo(() => {
    const all = response?.data ?? []
    return Object.fromEntries(STATUS_OPTIONS.map((s) => [s, all.filter((a) => a.status === s).length]))
  }, [response])

  return (
    <div>
      <PageHeader
        title="Appointments"
        description={
          isAdmin
            ? "Moderate every booking: filter by day or doctor, check tokens and payments, and update or cancel appointments. Cancelling frees the slot and emails the patient."
            : "Start, complete or cancel your appointments, and write prescriptions once they're completed."
        }
      />

      {error ? (
        <QueryError />
      ) : (
        <DataTable
          data={table.rows}
          columns={columns}
          isLoading={isLoading || isFetching}
          emptyMessage="No appointments found."
          pagination={table.pagination}
          meta={table.meta}
          search={{ ...table.search, placeholder: isAdmin ? "Search by doctor or patient..." : "Search by patient..." }}
          toolbarAction={
            <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
              <Input
                type="date"
                className="w-full sm:w-40"
                aria-label="Filter by visit day"
                value={dayFilter}
                onChange={(event) => setDayFilter(event.target.value)}
              />
              {dayFilter && (
                <Button variant="ghost" size="sm" onClick={() => setDayFilter("")}>
                  All days
                </Button>
              )}
              {isAdmin && (
                <Select value={doctorFilter} onValueChange={setDoctorFilter}>
                  <SelectTrigger className="w-full sm:w-48" aria-label="Filter by doctor">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All doctors</SelectItem>
                    {doctorOptions.map(([id, name]) => (
                      <SelectItem key={id} value={id}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses ({response?.data?.length ?? 0})</SelectItem>
                  {STATUS_OPTIONS.map((status) => (
                    <SelectItem key={status} value={status}>
                      {STATUS_LABEL[status]} ({counts[status] ?? 0})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          }
        />
      )}

      <ConfirmActionDialog
        open={!!pendingChange}
        onOpenChange={(open) => !open && setPendingChange(null)}
        title="Update appointment status"
        description={
          <>
            Change the appointment with <strong>{pendingChange?.appointment.patient?.name ?? "this patient"}</strong> on{" "}
            {formatClinicDateTime(pendingChange?.appointment.expectedTime)} from{" "}
            <strong>{STATUS_LABEL[pendingChange?.appointment.status ?? ""] ?? pendingChange?.appointment.status}</strong> to{" "}
            <strong>{STATUS_LABEL[pendingChange?.status ?? ""]}</strong>?
          </>
        }
        confirmLabel="Update"
        pendingLabel="Updating..."
        destructive={pendingChange?.status === "CANCELED"}
        action={() => changeAppointmentStatusAction(pendingChange!.appointment.id, pendingChange!.status)}
        invalidateKeys={[["appointments"], ["dashboard-stats"]]}
        successMessage="Appointment status updated"
      />

      <PrescriptionFormDialog
        open={!!prescribeFor}
        onOpenChange={(open) => !open && setPrescribeFor(null)}
        appointmentId={prescribeFor?.id}
        patientName={prescribeFor?.patient?.name}
      />
    </div>
  )
}

export default AppointmentsTable
