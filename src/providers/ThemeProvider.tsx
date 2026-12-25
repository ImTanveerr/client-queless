"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"
import { usePathname } from "next/navigation"

/** Areas where the user's theme choice applies. Public pages are designed light-only. */
const THEMED_PREFIXES = ["/dashboard", "/admin/dashboard", "/doctor/dashboard", "/my-profile", "/change-password"]

export const allowsUserTheme = (pathname: string) =>
  THEMED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))

/**
 * Light / dark / system theme (stored in localStorage by next-themes). usePathname also works
 * during the server render, so the right theme is applied before the first paint, without a flash.
 */
const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname()
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      forcedTheme={allowsUserTheme(pathname) ? undefined : "light"}
    >
      {children}
    </NextThemesProvider>
  )
}

export default ThemeProvider
