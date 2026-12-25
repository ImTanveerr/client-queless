import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"
import Link from "next/link"

const FinalCta = ({ isLoggedIn }: { isLoggedIn: boolean }) => (
  <section className="bg-white px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
    <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-50 via-cyan-50 to-white px-6 py-16 text-center ring-1 ring-teal-100 sm:px-10 lg:py-20">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-72 w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-200/50 blur-3xl" />
      </div>
      {/* oversized serial watermark */}
      <p className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 select-none font-mono text-[10rem] font-bold leading-none text-teal-600/[0.06] sm:text-[16rem]" aria-hidden="true">
        #07
      </p>

      <div className="relative mx-auto max-w-2xl space-y-5">
        <h2 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Get your serial.
          <br />
          <span className="text-teal-600">Skip the wait.</span>
        </h2>
        <p className="text-lg text-slate-600">Pick a doctor, choose a session, and know exactly when to come in.</p>
        <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
          <Button asChild size="lg" className="h-12 rounded-full px-7">
            <Link href="/consultation">
              Find a doctor <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          {!isLoggedIn && (
            <Button asChild size="lg" variant="outline" className="h-12 rounded-full border-teal-200 bg-white px-7 text-teal-700 hover:bg-teal-50">
              <Link href="/register">Create free account</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  </section>
)

export default FinalCta
