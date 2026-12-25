import { getDefaultDashboardRoute, type UserRole } from "@/lib/authUtils"
import { jwtUtils } from "@/lib/jwtUtils"
import { cookies } from "next/headers"
import PublicNavbarContent from "./PublicNavbarContent"

/** Reads the session locally from the access-token cookie — no backend round trip. */
const PublicNavbar = async () => {
  const accessToken = (await cookies()).get("accessToken")?.value
  const secret = process.env.JWT_ACCESS_SECRET

  let dashboardHref: string | null = null
  if (accessToken && secret) {
    const verified = jwtUtils.verifyToken(accessToken, secret)
    const role = verified.success ? (verified.data?.role as UserRole | undefined) : undefined
    if (role) dashboardHref = getDefaultDashboardRoute(role)
  }

  return <PublicNavbarContent dashboardHref={dashboardHref} />
}

export default PublicNavbar
