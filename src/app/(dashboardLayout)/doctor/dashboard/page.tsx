import DashboardPage from "@/components/modules/Dashboord/DashboardPage"
import { DoctorDashboardContent } from "@/components/modules/Dashboord/RoleDashboardContent"

export const dynamic = "force-dynamic"

const DoctorDashboardPage = () => <DashboardPage role="doctor" Content={DoctorDashboardContent} />

export default DoctorDashboardPage
