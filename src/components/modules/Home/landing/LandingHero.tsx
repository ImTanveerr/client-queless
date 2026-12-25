import { Button } from "@/components/ui/button"
import { BRAND } from "@/lib/brand"
import { ArrowRight, BadgeCheck, Search, ShieldCheck, Ticket } from "lucide-react"
import Link from "next/link"
import QueueTicket from "./QueueTicket"

const TRUST = [
  { icon: BadgeCheck, label: "Registered doctors" },
  { icon: Ticket, label: "Serial for every visit" },
  { icon: ShieldCheck, label: "Private health records" },
]

const LandingHero = ({ doctorCount, isLoggedIn }: { doctorCount: number; isLoggedIn: boolean }) => (
  <section className="relative isolate overflow-hidden bg-gradient-to-br from-teal-50 via-white to-cyan-50">
    {/* soft backdrop: faint grid + glows */}
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(15_118_110/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(15_118_110/0.06)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_top_left,black_35%,transparent_75%)]" />
      <div className="absolute -right-32 top-10 h-[28rem] w-[28rem] rounded-full bg-teal-200/40 blur-3xl" />
      <div className="absolute -bottom-40 -left-20 h-[24rem] w-[24rem] rounded-full bg-cyan-200/40 blur-3xl" />
    </div>

    <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8 lg:px-8 lg:py-24">
      <div className="space-y-7">
        <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-teal-700 shadow-sm ring-1 ring-teal-100">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-500" />
          </span>
          {doctorCount > 0 ? `${doctorCount} doctor${doctorCount === 1 ? "" : "s"} taking bookings` : "Now taking bookings"}
        </p>

        <h1 className="text-5xl font-bold leading-[1.03] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
          No more
          <br />
          <span className="bg-gradient-to-r from-teal-600 via-teal-500 to-cyan-500 bg-clip-text text-transparent">waiting rooms.</span>
        </h1>

        <p className="max-w-xl text-lg leading-relaxed text-slate-600">
          Book a serial with your doctor, get the time you&apos;re expected, and arrive when it&apos;s nearly your
          turn. Your visit — without the hours in a crowded chamber.
        </p>

        <form action="/consultation" method="get" role="search" className="flex max-w-xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl shadow-teal-900/10 ring-1 ring-slate-200 sm:flex-row">
          <label htmlFor="landing-search" className="sr-only">Search doctors or specialties</label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              id="landing-search"
              name="searchTerm"
              type="search"
              placeholder="Doctor or specialty"
              className="h-12 w-full rounded-xl bg-transparent pl-11 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
          </div>
          <Button type="submit" size="lg" className="h-12 rounded-xl px-6">
            Find a doctor
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <ul className="flex flex-wrap gap-x-6 gap-y-3">
          {TRUST.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2 text-sm text-slate-600">
              <Icon className="h-4 w-4 text-teal-600" />
              {label}
            </li>
          ))}
        </ul>

        {!isLoggedIn && (
          <p className="text-sm text-slate-500">
            New to {BRAND.name}?{" "}
            <Link href="/register" className="font-semibold text-teal-700 underline-offset-4 hover:underline">
              Create a free account
            </Link>
          </p>
        )}
      </div>

      <div className="flex justify-center lg:justify-end">
        <QueueTicket />
      </div>
    </div>
  </section>
)

export default LandingHero
