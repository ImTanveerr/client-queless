"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

import BrandLogo from "@/components/modules/Home/BrandLogo"
import { getIconComponent } from "@/lib/iconMapper"
import { cn } from "@/lib/utils"
import { type NavSection } from "@/types/dashboard.types"
import { type UserInfo } from "@/types/user.types"
import Link from "next/link"
import { usePathname } from "next/navigation"

interface SidebarNavProps {
  userInfo: UserInfo
  navItems: NavSection[]
  dashboardHome: string
  /** Called after a link is clicked (closes the mobile drawer). */
  onNavigate?: () => void
}

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super admin",
  ADMIN: "Admin",
  DOCTOR: "Doctor",
  PATIENT: "Patient",
}

/** Shared by the desktop sidebar and the mobile drawer. */
const SidebarNav = ({ userInfo, navItems, dashboardHome, onNavigate }: SidebarNavProps) => {
  const pathname = usePathname()

  // The dashboard home and "/" match exactly; other items also match their sub-pages.
  const isActive = (href: string) =>
    href === dashboardHome || href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center px-5">
        <BrandLogo inverted href={dashboardHome} />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Dashboard">
        {navItems.map((section, sectionIndex) => (
          <div key={section.title ?? sectionIndex} className="mt-4 first:mt-2">
            {section.title && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                {section.title.trim()}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = getIconComponent(item.icon)
                const active = isActive(item.href)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                      )}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-sidebar-primary" aria-hidden="true" />}
                      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-sidebar-primary" : "opacity-80 group-hover:opacity-100")} />
                      <span className="truncate">{item.title}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="m-3 flex items-center gap-3 rounded-xl bg-sidebar-accent/70 p-3">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarImage src={userInfo.image ?? undefined} alt="" className="object-cover" />
          <AvatarFallback className="bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
            {userInfo.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{userInfo.name}</p>
          <p className="truncate text-xs text-sidebar-foreground/60">{ROLE_LABEL[userInfo.role] ?? userInfo.role}</p>
        </div>
      </div>
    </div>
  )
}

export default SidebarNav
