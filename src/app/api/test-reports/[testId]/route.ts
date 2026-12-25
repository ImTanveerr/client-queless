import { openStoredPdf } from "@/lib/server/openStoredPdf"
import { type NextRequest } from "next/server"

/** Opens a prescribed test's lab report (PDF or image): the patient, their doctors, or an admin. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ testId: string }> }) {
  const { testId } = await params
  return openStoredPdf(request, `/diagnostics/ordered-tests/${encodeURIComponent(testId)}/report/view`)
}
