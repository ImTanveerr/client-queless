import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

/**
 * Shows the invoice PDF for a prescription's tests (patients: their own; admins: any). The backend
 * builds the PDF on request, so this passes it straight through with the login cookies.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ prescriptionId: string }> }) {
  const { prescriptionId } = await params
  const cookieHeader = (await cookies())
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ")

  const response = await fetch(`${API_BASE_URL}/diagnostics/orders/${encodeURIComponent(prescriptionId)}/invoice`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
  })

  if (response.status === 401) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("redirect", request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }
  if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) {
    const body = await response.json().catch(() => null)
    return new NextResponse(body?.message ?? "This invoice isn't available.", {
      status: response.ok ? 502 : response.status,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
  }

  return new NextResponse(response.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": response.headers.get("content-disposition") ?? "inline",
      "Cache-Control": "private, no-store",
    },
  })
}
