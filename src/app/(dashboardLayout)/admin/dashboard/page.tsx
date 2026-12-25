import AdminDashboardContent from "@/components/modules/Dashboord/AdminDashboardContent"
import DashboardPage from "@/components/modules/Dashboord/DashboardPage"

// Uses request cookies for the authenticated API call; never prerender.
export const dynamic = "force-dynamic"

const AdminDashboardPage = () => <DashboardPage role="admin" Content={AdminDashboardContent} />

export default AdminDashboardPage
