import MyDiagnosticTests from "@/components/modules/Patient/Diagnostics/MyDiagnosticTests"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Diagnostic Tests" }

/** Stripe returns here with ?session_id=cs_... after paying, or ?payment=cancelled. */
const DiagnosticsPage = async ({ searchParams }: { searchParams: Promise<{ session_id?: string; payment?: string }> }) => {
  const { session_id: sessionId, payment } = await searchParams
  return <MyDiagnosticTests key={sessionId ?? payment ?? "list"} sessionId={sessionId} cancelled={payment === "cancelled"} />
}

export default DiagnosticsPage
