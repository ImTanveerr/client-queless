import DiagnosticsLanding from "@/components/modules/Home/diagnostics/DiagnosticsLanding"
import { getPublicDiagnosticCatalog } from "@/services/diagnostic.services"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Diagnostics",
  description: "Lab tests and scans with current prices and preparation notes. Prescribed by your doctor, paid online or at the lab, reports online.",
}

// Rebuilt at most every 5 minutes, so price changes show up without a redeploy.
export const revalidate = 300

const DiagnosticsPage = async () => <DiagnosticsLanding tests={await getPublicDiagnosticCatalog()} />

export default DiagnosticsPage
