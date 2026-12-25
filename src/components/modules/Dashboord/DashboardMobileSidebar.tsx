"use client"

import { SheetTitle } from "@/components/ui/sheet"
import { type NavSection } from "@/types/dashboard.types"
import { type UserInfo } from "@/types/user.types"
import SidebarNav from "./SidebarNav"

interface DashboardMobileSidebarProps {
  userInfo: UserInfo
  navItems: NavSection[]
  dashboardHome: string
  onNavigate?: () => void
}

const DashboardMobileSidebar = (props: DashboardMobileSidebarProps) => (
  <>
    <SheetTitle className="sr-only">Navigation menu</SheetTitle>
    <SidebarNav {...props} />
  </>
)

export default DashboardMobileSidebar
