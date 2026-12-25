import { CalendarDays, MapPin, Ticket } from "lucide-react"

const STEPS = [
  {
    icon: CalendarDays,
    title: "Pick a doctor & session",
    text: "Search by name or specialty, compare fees and ratings, and choose one of the doctor's weekly sessions.",
  },
  {
    icon: Ticket,
    title: "Get your serial",
    text: "You instantly get the next serial number and the time you're expected — by email and in your dashboard. Pay now or later.",
  },
  {
    icon: MapPin,
    title: "Arrive & see the doctor",
    text: "Come to the chamber a few minutes before your time. Afterwards your prescription arrives as a PDF.",
  },
]

const StepsSection = () => (
  <section className="bg-slate-50 px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-labelledby="steps-heading">
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">How it works</p>
          <h2 id="steps-heading" className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Three steps. One serial.
          </h2>
        </div>
        <p className="max-w-sm text-slate-600">Booking takes about a minute. The waiting is what we cut out.</p>
      </div>

      <ol className="mt-10 grid gap-4 sm:mt-14 sm:gap-5 lg:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, index) => (
          <li key={title} className="group relative overflow-hidden rounded-3xl bg-white p-6 ring-1 sm:p-8 ring-slate-200 transition-shadow hover:shadow-xl hover:shadow-slate-900/5">
            <span className="pointer-events-none absolute -right-2 -top-6 font-mono text-[7rem] font-bold leading-none text-slate-100 transition-colors group-hover:text-teal-50" aria-hidden="true">
              {index + 1}
            </span>
            {/* Icon beside the text on tablets, above it in the 3-column desktop layout. */}
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6 lg:flex-col lg:gap-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white">
                <Icon className="h-5 w-5" />
              </span>
              <div className="sm:pr-16 lg:pr-0">
                <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 leading-relaxed text-slate-600">{text}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  </section>
)

export default StepsSection
