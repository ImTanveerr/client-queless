"use client"

import { type NavSection } from "@/types/dashboard.types"
import { type UserInfo } from "@/types/user.types"
import SidebarNav from "./SidebarNav"

interface DashboardSidebarContentProps {
  userInfo: UserInfo
  navItems: NavSection[]
  dashboardHome: string
}

/** Desktop sidebar (hidden below md; the navbar opens the same nav in a drawer). */
const DashboardSidebarContent = (props: DashboardSidebarContentProps) => (
  <aside className="hidden h-full w-64 shrink-0 border-r border-sidebar-border md:block">
    <SidebarNav {...props} />
  </aside>
)

export default DashboardSidebarContent
