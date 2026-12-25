import { openStoredPdf } from "@/lib/server/openStoredPdf"
import { type NextRequest } from "next/server"

/** Opens an appointment's invoice PDF in the browser (patients: their own; admins: any). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ appointmentId: string }> }) {
  const { appointmentId } = await params
  return openStoredPdf(request, `/payments/invoice/${encodeURIComponent(appointmentId)}`)
}
