"use client"

import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import DateCell from "@/components/shared/cell/DateCell"
import StatusBadgeCell from "@/components/shared/cell/StatusBadgeCell"
import UserInfoCell from "@/components/shared/cell/UserInfoCell"
import PageHeader from "@/components/shared/PageHeader"
import DataTable from "@/components/shared/table/DataTable"
import { type DataTableFilterConfig, type DataTableFilterValues } from "@/components/shared/table/DataTableFilters"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useRowActionModalState } from "@/hooks/useRowActionModalState"
import { useServerManagedDataTable } from "@/hooks/useServerManagedDataTable"
import { serverManagedFilter, useServerManagedDataTableFilters } from "@/hooks/useServerManagedDataTableFilters"
import { useServerManagedDataTableSearch } from "@/hooks/useServerManagedDataTableSearch"
import { changeUserStatusAction } from "@/services/admin.services"
import { deletePatientAction, getPatients } from "@/services/patient.services"
import { type PaginationMeta } from "@/types/api.types"
import { UserStatus } from "@/types/doctor.types"
import { type IAdminPatient } from "@/types/patient.types"
import { useQuery } from "@tanstack/react-query"
import { type ColumnDef } from "@tanstack/react-table"
import { useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import EditPatientDialog from "./EditPatientDialog"
import { BLOOD_GROUP_LABEL } from "./patientLabels"
import ViewPatientDialog from "./ViewPatientDialog"

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10
const STATUS_FILTER_KEY = "user.status"
const GENDER_FILTER_KEY = "patientHealthData.gender"
const BLOOD_GROUP_FILTER_KEY = "patientHealthData.bloodGroup"

const PATIENT_FILTER_DEFINITIONS = [
  serverManagedFilter.single(STATUS_FILTER_KEY),
  serverManagedFilter.single(GENDER_FILTER_KEY),
  serverManagedFilter.single(BLOOD_GROUP_FILTER_KEY),
]

const FILTER_CONFIGS: DataTableFilterConfig[] = [
  {
    id: STATUS_FILTER_KEY,
    label: "Account",
    type: "single-select",
    options: [
      { label: "Active", value: "ACTIVE" },
      { label: "Blocked", value: "BLOCKED" },
    ],
  },
  {
    id: GENDER_FILTER_KEY,
    label: "Gender",
    type: "single-select",
    options: [
      { label: "Male", value: "MALE" },
      { label: "Female", value: "FEMALE" },
      { label: "Other", value: "OTHER" },
    ],
  },
  {
    id: BLOOD_GROUP_FILTER_KEY,
    label: "Blood group",
    type: "single-select",
    options: Object.entries(BLOOD_GROUP_LABEL).map(([value, label]) => ({ label, value })),
  },
]

/** Admin-only list of patient accounts: monitor, edit contact details, block/unblock, delete. */
const PatientsTable = ({ initialQueryString }: { initialQueryString: string }) => {
  const searchParams = useSearchParams()
  const [statusTarget, setStatusTarget] = useState<IAdminPatient | null>(null)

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
  } = useRowActionModalState<IAdminPatient>()

  const {
    queryStringFromUrl,
    optimisticSortingState,
    optimisticPaginationState,
    isRouteRefreshPending,
    updateParams,
    handleSortingChange,
    handlePaginationChange,
  } = useServerManagedDataTable({ searchParams, defaultPage: DEFAULT_PAGE, defaultLimit: DEFAULT_LIMIT })

  const queryString = queryStringFromUrl || initialQueryString

  const { searchTermFromUrl, handleDebouncedSearchChange } = useServerManagedDataTableSearch({ searchParams, updateParams })

  const { filterValues, handleFilterChange, clearAllFilters } = useServerManagedDataTableFilters({
    searchParams,
    definitions: PATIENT_FILTER_DEFINITIONS,
    updateParams,
  })

  const { data: response, isLoading, isFetching } = useQuery({
    queryKey: ["patients", queryString],
    queryFn: () => getPatients(queryString),
  })

  const patients = response?.data ?? []
  const meta: PaginationMeta | undefined = response?.meta

  const filterValuesForTable = useMemo<DataTableFilterValues>(
    () => ({
      [STATUS_FILTER_KEY]: filterValues[STATUS_FILTER_KEY],
      [GENDER_FILTER_KEY]: filterValues[GENDER_FILTER_KEY],
      [BLOOD_GROUP_FILTER_KEY]: filterValues[BLOOD_GROUP_FILTER_KEY],
    }),
    [filterValues],
  )

  const columns = useMemo<ColumnDef<IAdminPatient>[]>(
    () => [
      {
        id: "name",
        accessorKey: "name",
        header: "Patient",
        cell: ({ row }) => (
          <UserInfoCell name={row.original.name} email={row.original.email} profilePhoto={row.original.profilePhoto ?? undefined} />
        ),
      },
      {
        id: "contactNumber",
        accessorKey: "contactNumber",
        header: "Contact",
        enableSorting: false,
        cell: ({ row }) => <span className="text-sm">{row.original.contactNumber || "-"}</span>,
      },
      {
        id: "health",
        header: "Health",
        enableSorting: false,
        cell: ({ row }) => {
          const health = row.original.patientHealthData
          if (!health) return <span className="text-xs text-muted-foreground">Not filled</span>
          return (
            <div className="flex flex-wrap gap-1">
              <Badge variant="secondary" className="font-normal capitalize">{health.gender.toLowerCase()}</Badge>
              <Badge variant="outline" className="font-normal">{BLOOD_GROUP_LABEL[health.bloodGroup]}</Badge>
            </div>
          )
        },
      },
      {
        id: "visits",
        header: "Visits",
        enableSorting: false,
        cell: ({ row }) => <span className="text-sm tabular-nums">{row.original._count.appointments}</span>,
      },
      {
        id: "status",
        header: "Account",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-col items-start gap-1">
            <StatusBadgeCell status={(row.original.user?.status ?? "ACTIVE") as UserStatus} />
            {!row.original.user?.emailVerified && <span className="text-xs text-muted-foreground">Email not verified</span>}
          </div>
        ),
      },
      {
        id: "createdAt",
        accessorKey: "createdAt",
        header: "Joined",
        cell: ({ row }) => <DateCell date={row.original.createdAt} />,
      },
      {
        id: "access",
        header: "Access",
        enableSorting: false,
        cell: ({ row }) => {
          const blocked = row.original.user?.status === "BLOCKED"
          return (
            <Button size="sm" variant={blocked ? "outline" : "ghost"} onClick={() => setStatusTarget(row.original)}>
              {blocked ? "Unblock" : "Block"}
            </Button>
          )
        },
      },
    ],
    [],
  )

  const statusTargetBlocked = statusTarget?.user?.status === "BLOCKED"

  return (
    <>
      <PageHeader
        eyebrow="User management"
        title="Patients"
        description="Monitor patient accounts, review their visits and health records, correct contact details, and block or remove accounts."
      />

      <DataTable
        data={patients}
        columns={columns}
        isLoading={isLoading || isFetching || isRouteRefreshPending}
        emptyMessage="No patients found."
        sorting={{ state: optimisticSortingState, onSortingChange: handleSortingChange }}
        pagination={{ state: optimisticPaginationState, onPaginationChange: handlePaginationChange }}
        search={{
          initialValue: searchTermFromUrl,
          placeholder: "Search by name, email, phone or address...",
          debounceMs: 700,
          onDebouncedChange: handleDebouncedSearchChange,
        }}
        filters={{
          configs: FILTER_CONFIGS,
          values: filterValuesForTable,
          onFilterChange: handleFilterChange,
          onClearAll: clearAllFilters,
        }}
        meta={meta}
        actions={tableActions}
      />

      <ViewPatientDialog open={isViewDialogOpen} onOpenChange={onViewOpenChange} patientId={viewingItem?.id} />

      <EditPatientDialog open={isEditModalOpen} onOpenChange={onEditOpenChange} patient={editingItem} />

      <ConfirmActionDialog
        open={isDeleteDialogOpen}
        onOpenChange={onDeleteOpenChange}
        title="Delete patient"
        description={
          <>
            Remove <strong>{deletingItem?.name}</strong> ({deletingItem?.email})? They are signed out and can no longer log in.
            Their upcoming appointments are cancelled; past visits, prescriptions and reports are kept.
          </>
        }
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        destructive
        action={() => deletePatientAction(deletingItem!.id)}
        invalidateKeys={[["patients"], ["dashboard-stats"]]}
        successMessage="Patient deleted"
      />

      <ConfirmActionDialog
        open={!!statusTarget}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={statusTargetBlocked ? "Unblock patient" : "Block patient"}
        description={
          statusTargetBlocked ? (
            <>Restore access for <strong>{statusTarget?.name}</strong>? They&apos;ll be able to sign in and book again.</>
          ) : (
            <>
              Block <strong>{statusTarget?.name}</strong>? They won&apos;t be able to sign in or book until unblocked. Existing
              appointments are not changed.
            </>
          )
        }
        confirmLabel={statusTargetBlocked ? "Unblock" : "Block"}
        destructive={!statusTargetBlocked}
        action={() =>
          changeUserStatusAction({ userId: statusTarget!.userId, userStatus: statusTargetBlocked ? "ACTIVE" : "BLOCKED" })
        }
        invalidateKeys={[["patients"]]}
        successMessage={statusTargetBlocked ? "Patient unblocked" : "Patient blocked"}
      />
    </>
  )
}

export default PatientsTable
