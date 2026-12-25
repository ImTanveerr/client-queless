import { BRAND } from "@/lib/brand"
import { cn } from "@/lib/utils"
import { Check, X } from "lucide-react"

interface Step {
  time: string
  text: string
}

const OLD_WAY: Step[] = [
  { time: "5:00 PM", text: "Arrive early to get a place in the line" },
  { time: "5:00 – 8:00 PM", text: "Wait in a crowded chamber, unsure when you'll be called" },
  { time: "8:15 PM", text: "Finally see the doctor" },
]

const NEW_WAY: Step[] = [
  { time: "Any time", text: "Book online and get serial #7, expected around 6:40 PM" },
  { time: "6:30 PM", text: "Arrive a few minutes before your expected time" },
  { time: "~6:40 PM", text: "See the doctor — then get your prescription by email" },
]

const Timeline = ({ steps, tone }: { steps: Step[]; tone: "old" | "new" }) => (
  <ol className={cn("relative space-y-6 border-l-2 border-dashed pl-6", tone === "old" ? "border-slate-300" : "border-teal-400")}>
    {steps.map((step) => (
      <li key={step.time} className="relative">
        <span
          className={cn(
            "absolute -left-[33px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-4",
            tone === "old" ? "bg-slate-300 ring-white" : "bg-teal-500 ring-white",
          )}
          aria-hidden="true"
        />
        <p className={cn("font-mono text-sm font-semibold", tone === "old" ? "text-slate-500" : "text-teal-700")}>{step.time}</p>
        <p className="mt-0.5 text-base text-slate-700">{step.text}</p>
      </li>
    ))}
  </ol>
)

/** Same evening, two ways — an illustrative example, not a statistic. */
const BeforeAfterSection = () => (
  <section className="bg-white px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-labelledby="before-after-heading">
    <div className="mx-auto max-w-6xl">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Why {BRAND.name}</p>
        <h2 id="before-after-heading" className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Same doctor.
          <br />
          Hours less waiting.
        </h2>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
          <div className="mb-8 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-slate-500"><X className="h-4 w-4" /></span>
            <h3 className="text-lg font-semibold text-slate-500">The usual way</h3>
          </div>
          <Timeline steps={OLD_WAY} tone="old" />
        </div>

        <div className="relative rounded-3xl border border-teal-200 bg-white p-6 sm:p-8 shadow-xl shadow-teal-900/5">
          <div className="mb-8 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-500 text-white"><Check className="h-4 w-4" /></span>
            <h3 className="text-lg font-semibold text-slate-900">With {BRAND.name}</h3>
          </div>
          <Timeline steps={NEW_WAY} tone="new" />
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-500">An example evening. Your expected time depends on your serial and the doctor&apos;s minutes per patient.</p>
    </div>
  </section>
)

export default BeforeAfterSection
