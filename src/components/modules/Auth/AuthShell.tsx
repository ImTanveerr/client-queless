import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { BRAND } from "@/lib/brand"
import { cn } from "@/lib/utils"
import { BadgeCheck, CalendarCheck2, FileText, Ticket, type LucideIcon } from "lucide-react"

const HIGHLIGHTS = [
  { icon: CalendarCheck2, text: "Book a verified doctor in under a minute" },
  { icon: Ticket, text: "Get a visit token for your exact time — no waiting room" },
  { icon: FileText, text: "Prescriptions and invoices land in your inbox" },
  { icon: BadgeCheck, text: "Your health records, private and in one place" },
]

/** Branded side panel shown next to the form on large screens. */
const BrandPanel = () => (
  <div className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-teal-700 to-slate-900 p-10 text-white lg:flex lg:flex-col lg:justify-between">
    <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-300/20 blur-3xl" aria-hidden="true" />
    <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-cyan-300/10 blur-3xl" aria-hidden="true" />
    <p className="relative text-sm font-semibold uppercase tracking-widest text-teal-200">{BRAND.name}</p>
    <div className="relative space-y-6">
      <p className="text-3xl font-bold leading-tight tracking-tight">{BRAND.tagline}.</p>
      <ul className="space-y-4">
        {HIGHLIGHTS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3 text-sm text-teal-50/90">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
              <Icon className="h-4 w-4" />
            </span>
            <span className="pt-1.5">{text}</span>
          </li>
        ))}
      </ul>
    </div>
    <p className="relative text-xs text-teal-100/60">Not for emergencies — call 999.</p>
  </div>
)

interface AuthShellProps {
  icon: LucideIcon
  title: string
  description: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  /** Small progress indicator, e.g. for the doctor first-login flow. */
  steps?: { label: string; state: "done" | "current" | "todo" }[]
}

/** Shared card layout for auth pages (forgot / reset password, verify email). */
const AuthShell = ({ icon: Icon, title, description, children, footer, steps }: AuthShellProps) => (
  <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-stretch gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:py-12">
    <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-primary/10 to-transparent" aria-hidden="true" />

    <BrandPanel />

    <div className="flex items-center justify-center">
    <Card className="w-full max-w-md shadow-xl shadow-primary/5">
      <CardHeader className="space-y-4 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="h-6 w-6" />
        </span>

        {steps && (
          <ol className="flex items-center justify-center gap-2" aria-label="Progress">
            {steps.map((step, index) => (
              <li key={step.label} className="flex items-center gap-2">
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-medium",
                    step.state === "done" && "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
                    step.state === "current" && "bg-primary text-primary-foreground",
                    step.state === "todo" && "bg-muted text-muted-foreground",
                  )}
                  aria-current={step.state === "current" ? "step" : undefined}
                >
                  {step.state === "done" ? "✓ " : ""}
                  {step.label}
                </span>
                {index < steps.length - 1 && <span className="h-px w-4 bg-border" aria-hidden="true" />}
              </li>
            ))}
          </ol>
        )}

        <div className="space-y-1.5">
          <CardTitle className="text-2xl font-bold">
            <h1>{title}</h1>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </CardHeader>

      <CardContent>{children}</CardContent>

      {footer && <CardFooter className="justify-center border-t pt-4 text-sm text-muted-foreground">{footer}</CardFooter>}
    </Card>
    </div>
  </div>
)

export default AuthShell
