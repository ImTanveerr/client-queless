import { cn } from "@/lib/utils"
import { CheckCircle2, Clock3, FileText, TestTube2 } from "lucide-react"

export type LabTestStatusValue = "ORDERED" | "SAMPLE_COLLECTED" | "REPORT_READY"

const STATUS = {
  ORDERED: { label: "Ordered", icon: Clock3, tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200" },
  SAMPLE_COLLECTED: { label: "Sample collected", icon: TestTube2, tone: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200" },
  REPORT_READY: { label: "Report ready", icon: CheckCircle2, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
} as const

/** Where a prescribed test is: ordered → sample collected → report ready. */
export const LabTestStatusBadge = ({ status, className }: { status?: LabTestStatusValue | null; className?: string }) => {
  const { label, icon: Icon, tone } = STATUS[status ?? "ORDERED"]
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", tone, className)}>
      <Icon className="size-3" />
      {label}
    </span>
  )
}

/** Opens a test's lab report in a new tab (the server checks who may see it). */
export const LabReportLink = ({ testId, className }: { testId: string; className?: string }) => (
  <a
    href={`/api/test-reports/${encodeURIComponent(testId)}`}
    target="_blank"
    rel="noopener noreferrer"
    className={cn("inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline", className)}
  >
    <FileText className="size-3.5" />
    View report
  </a>
)
