import { openStoredPdf } from "@/lib/server/openStoredPdf"
import { type NextRequest } from "next/server"

/** Opens a prescription PDF in the browser (its patient, its doctor, or an admin). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return openStoredPdf(request, `/prescriptions/${encodeURIComponent(id)}/pdf`)
}
