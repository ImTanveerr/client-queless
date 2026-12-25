"use client"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { LayoutDashboard, Menu } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import BrandLogo from "./BrandLogo"
import NotificationBell from "@/components/shared/NotificationBell"

const NAV_LINKS = [
  { href: "/consultation", label: "Find a Doctor" },
  { href: "/diagnostics", label: "Diagnostics" },
  { href: "/medicine", label: "Medicine" },
  { href: "/health-plans", label: "Health Plans" },
  { href: "/ngos", label: "NGOs" },
]

interface PublicNavbarContentProps {
  dashboardHref: string | null
}

const PublicNavbarContent = ({ dashboardHref }: PublicNavbarContentProps) => {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-all duration-300",
        scrolled ? "border-b bg-background/80 shadow-sm backdrop-blur-lg" : "border-b border-transparent bg-transparent",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8" aria-label="Main">
        <BrandLogo />

        <ul className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive(link.href) ? "bg-primary/10 text-teal-800" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:ml-0">
          {/* Signed-in visitors see their notifications on the public site too (all screen sizes). */}
          {dashboardHref && <NotificationBell />}
          <div className="hidden items-center gap-2 lg:flex">
          {dashboardHref ? (
            <Button asChild className="rounded-full">
              <Link href={dashboardHref}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="rounded-full">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild className="rounded-full shadow-md shadow-primary/20">
                <Link href="/register">Get started</Link>
              </Button>
            </>
          )}
          </div>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle asChild>
                <div><BrandLogo /></div>
              </SheetTitle>
            </SheetHeader>
            <ul className="flex flex-col gap-1 px-4">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "block rounded-lg px-3 py-2.5 text-sm font-medium",
                      isActive(link.href) ? "bg-primary/10 text-teal-800" : "hover:bg-muted",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2 px-4">
              {dashboardHref ? (
                <Button asChild>
                  <Link href={dashboardHref} onClick={() => setOpen(false)}>Go to dashboard</Link>
                </Button>
              ) : (
                <>
                  <Button asChild>
                    <Link href="/register" onClick={() => setOpen(false)}>Get started</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>
                  </Button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  )
}

export default PublicNavbarContent
