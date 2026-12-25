import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

/**
 * Opens a file stored on Cloudinary (invoice, prescription, medical report). The backend checks access and returns a
 * short-lived signed link that shows the PDF in the browser; this forwards the login cookies (they
 * live on the frontend's domain) and redirects there.
 */
export const openStoredPdf = async (request: NextRequest, backendPath: string) => {
  const cookieHeader = (await cookies())
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ")

  const response = await fetch(`${API_BASE_URL}${backendPath}`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
  })

  if (response.status === 401) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("redirect", request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  const body = await response.json().catch(() => null)
  const url: unknown = body?.data?.url

  if (!response.ok || typeof url !== "string") {
    return new NextResponse(body?.message ?? "This document isn't available.", {
      status: response.ok ? 502 : response.status,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
  }

  const redirect = NextResponse.redirect(url)
  redirect.headers.set("Cache-Control", "private, no-store")
  return redirect
}
