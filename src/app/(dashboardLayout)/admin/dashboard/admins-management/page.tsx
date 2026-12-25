import AdminsTable from "@/components/modules/Admin/AdminsManagement/AdminsTable"
import { getCurrentUser } from "@/lib/currentUser"

const AdminsManagementPage = async () => {
  const userInfo = await getCurrentUser()

  return (
    <AdminsTable
      currentUserEmail={userInfo?.email ?? ""}
      isSuperAdmin={userInfo?.role === "SUPER_ADMIN"}
    />
  )
}

export default AdminsManagementPage
