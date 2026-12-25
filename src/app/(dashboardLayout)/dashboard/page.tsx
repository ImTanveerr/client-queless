import DashboardPage from "@/components/modules/Dashboord/DashboardPage"
import { PatientDashboardContent } from "@/components/modules/Dashboord/RoleDashboardContent"

export const dynamic = "force-dynamic"

const PatientDashboardPage = () => <DashboardPage role="patient" Content={PatientDashboardContent} />

export default PatientDashboardPage
