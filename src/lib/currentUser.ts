import { getUserInfo } from "@/services/auth.services"
import { cache } from "react"

/**
 * The signed-in user for the current request, fetched at most once per render.
 * Use this in server components (layouts, pages) instead of calling getUserInfo() directly:
 * the dashboard navbar and sidebar both need it, and without cache() each made its own request.
 */
export const getCurrentUser = cache(getUserInfo)
