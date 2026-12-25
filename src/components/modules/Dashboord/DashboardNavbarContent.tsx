"use client"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { type NavSection } from "@/types/dashboard.types"
import { type UserInfo } from "@/types/user.types"
import { ExternalLink, Menu } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import DashboardMobileSidebar from "./DashboardMobileSidebar"
import NotificationBell from "@/components/shared/NotificationBell"
import ThemeToggle from "@/components/shared/ThemeToggle"
import UserDropdown from "./UserDropdown"

interface DashboardNavbarProps {
  userInfo: UserInfo
  navItems: NavSection[]
  dashboardHome: string
}

/** Title of the nav item for the current page (longest matching href wins). */
const useCurrentPageTitle = (navItems: NavSection[], dashboardHome: string) => {
  const pathname = usePathname()
  if (pathname === dashboardHome) return "Overview"
  const match = navItems
    .flatMap((section) => section.items)
    .filter((item) => item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]
  return match?.title ?? "Dashboard"
}

const DashboardNavbarContent = ({ dashboardHome, navItems, userInfo }: DashboardNavbarProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const title = useCurrentPageTitle(navItems, dashboardHome)

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-lg md:px-6">
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 border-none p-0">
          <DashboardMobileSidebar
            userInfo={userInfo}
            dashboardHome={dashboardHome}
            navItems={navItems}
            onNavigate={() => setIsOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold">{title}</p>
      </div>

      <Button asChild variant="ghost" size="sm" className="hidden text-muted-foreground sm:inline-flex">
        <Link href="/">
          Visit site
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </Button>
      <ThemeToggle />
      <NotificationBell />
      <UserDropdown userInfo={userInfo} />
    </header>
  )
}

export default DashboardNavbarContent
