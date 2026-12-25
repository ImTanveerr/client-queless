import { openStoredPdf } from "@/lib/server/openStoredPdf"
import { type NextRequest } from "next/server"

/** Opens a patient's medical report (PDF or image) in the browser: the patient, their doctors, or an admin. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params
  return openStoredPdf(request, `/patients/reports/${encodeURIComponent(reportId)}/view`)
}
