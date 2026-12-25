import { Button } from "@/components/ui/button"
import { BRAND } from "@/lib/brand"
import { ArrowRight, type LucideIcon } from "lucide-react"
import Link from "next/link"

interface ComingSoonPageProps {
  icon: LucideIcon
  eyebrow: string
  title: string
  description: string
  /** What the section will offer — shown as a short list. */
  plans: string[]
}

/** Shared layout for public sections that aren't live yet. Says so honestly and points to booking. */
const ComingSoonPage = ({ icon: Icon, eyebrow, title, description, plans }: ComingSoonPageProps) => (
  <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
    <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-8 sm:p-12">
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />
      <div className="relative grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-center">
        <div className="space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            Coming soon to {BRAND.name}
          </span>
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
            <p className="text-base leading-relaxed text-muted-foreground">{description}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-full">
              <Link href="/consultation">
                Book a doctor now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <Link href="/">Back to home</Link>
            </Button>
          </div>
        </div>

        <div className="rounded-2xl bg-muted/50 p-6">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Icon className="h-6 w-6" />
          </span>
          <p className="mb-3 text-sm font-semibold">What&apos;s planned</p>
          <ul className="space-y-2.5">
            {plans.map((plan) => (
              <li key={plan} className="flex gap-2 text-sm text-muted-foreground">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                {plan}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  </section>
)

export default ComingSoonPage
