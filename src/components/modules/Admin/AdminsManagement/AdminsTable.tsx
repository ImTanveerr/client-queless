"use client"

import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import DateCell from "@/components/shared/cell/DateCell"
import StatusBadgeCell from "@/components/shared/cell/StatusBadgeCell"
import UserInfoCell from "@/components/shared/cell/UserInfoCell"
import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import DataTable from "@/components/shared/table/DataTable"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useClientDataTable } from "@/hooks/useClientDataTable"
import { useRowActionModalState } from "@/hooks/useRowActionModalState"
import { changeUserStatusAction, deleteAdminAction, getAdmins } from "@/services/admin.services"
import { type IAdmin } from "@/types/admin.types"
import { UserStatus } from "@/types/doctor.types"
import { useQuery } from "@tanstack/react-query"
import { type ColumnDef } from "@tanstack/react-table"
import { Plus } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import AdminFormDialog from "./AdminFormDialog"

interface AdminsTableProps {
  currentUserEmail: string
  isSuperAdmin: boolean
}

const AdminsTable = ({ currentUserEmail, isSuperAdmin }: AdminsTableProps) => {
  const { data: response, isLoading, isFetching, error } = useQuery({
    queryKey: ["admins"],
    queryFn: getAdmins,
  })

  const [createOpen, setCreateOpen] = useState(false)
  const [statusTarget, setStatusTarget] = useState<IAdmin | null>(null)
  const {
    editingItem,
    deletingItem,
    isEditModalOpen,
    isDeleteDialogOpen,
    onEditOpenChange,
    onDeleteOpenChange,
    tableActions,
  } = useRowActionModalState<IAdmin>({ enableView: false, enableEdit: isSuperAdmin, enableDelete: isSuperAdmin })

  // Soft-deleted admins stay in the database; hide them from the list.
  const admins = useMemo(() => (response?.data ?? []).filter((admin) => !admin.isDeleted), [response])

  const getSearchText = useCallback(
    (admin: IAdmin) => `${admin.name} ${admin.email} ${admin.contactNumber ?? ""} ${admin.user?.role ?? ""}`,
    [],
  )
  const table = useClientDataTable({ data: admins, getSearchText })

  const columns = useMemo<ColumnDef<IAdmin>[]>(
    () => [
      {
        id: "admin",
        header: "Admin",
        cell: ({ row }) => (
          <UserInfoCell name={row.original.name} email={row.original.email} profilePhoto={row.original.profilePhoto ?? undefined} />
        ),
      },
      {
        id: "role",
        header: "Role",
        cell: ({ row }) =>
          row.original.user?.role === "SUPER_ADMIN" ? <Badge>Super admin</Badge> : <Badge variant="secondary">Admin</Badge>,
      },
      {
        id: "contactNumber",
        header: "Contact",
        cell: ({ row }) => <span className="text-sm">{row.original.contactNumber || "-"}</span>,
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadgeCell status={(row.original.user?.status ?? "ACTIVE") as UserStatus} />,
      },
      {
        id: "createdAt",
        header: "Joined",
        cell: ({ row }) => <DateCell date={row.original.createdAt} />,
      },
      {
        id: "statusAction",
        header: "Access",
        cell: ({ row }) => {
          const admin = row.original
          if (!isSuperAdmin || admin.email === currentUserEmail) return <span className="text-xs text-muted-foreground">-</span>
          const blocked = admin.user?.status === "BLOCKED"
          return (
            <Button size="sm" variant={blocked ? "outline" : "ghost"} onClick={() => setStatusTarget(admin)}>
              {blocked ? "Unblock" : "Block"}
            </Button>
          )
        },
      },
    ],
    [currentUserEmail, isSuperAdmin],
  )

  const statusTargetBlocked = statusTarget?.user?.status === "BLOCKED"

  return (
    <div>
      <PageHeader
        title="Admins"
        description={
          isSuperAdmin
            ? "Create, edit, block and remove admin accounts."
            : "Admins on the platform. Only super admins can edit or remove them."
        }
      />

      {error ? (
        <QueryError />
      ) : (
        <DataTable
          data={table.rows}
          columns={columns}
          isLoading={isLoading || isFetching}
          emptyMessage="No admins found."
          pagination={table.pagination}
          meta={table.meta}
          search={{ ...table.search, placeholder: "Search by name, email or role..." }}
          toolbarAction={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create admin
            </Button>
          }
          actions={isSuperAdmin ? tableActions : undefined}
        />
      )}

      <AdminFormDialog open={createOpen} onOpenChange={setCreateOpen} canCreateSuperAdmin={isSuperAdmin} />
      <AdminFormDialog open={isEditModalOpen} onOpenChange={onEditOpenChange} admin={editingItem} />

      <ConfirmActionDialog
        open={isDeleteDialogOpen}
        onOpenChange={onDeleteOpenChange}
        title="Delete admin"
        description={
          <>
            Remove <strong>{deletingItem?.name}</strong> ({deletingItem?.email})? Their sessions are ended and they can no longer sign in.
          </>
        }
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        destructive
        action={() => deleteAdminAction(deletingItem!.id)}
        invalidateKeys={[["admins"]]}
        successMessage="Admin deleted"
      />

      <ConfirmActionDialog
        open={!!statusTarget}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={statusTargetBlocked ? "Unblock admin" : "Block admin"}
        description={
          statusTargetBlocked
            ? <>Restore access for <strong>{statusTarget?.name}</strong>?</>
            : <>Block <strong>{statusTarget?.name}</strong>? They won&apos;t be able to use the dashboard until unblocked.</>
        }
        confirmLabel={statusTargetBlocked ? "Unblock" : "Block"}
        destructive={!statusTargetBlocked}
        action={() =>
          changeUserStatusAction({ userId: statusTarget!.userId, userStatus: statusTargetBlocked ? "ACTIVE" : "BLOCKED" })
        }
        invalidateKeys={[["admins"]]}
        successMessage={statusTargetBlocked ? "Admin unblocked" : "Admin blocked"}
      />
    </div>
  )
}

export default AdminsTable
