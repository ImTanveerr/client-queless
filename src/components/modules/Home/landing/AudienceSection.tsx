import { Button } from "@/components/ui/button"
import { ArrowRight, CalendarClock, ClipboardList, FileText, FolderHeart, ListOrdered, Mail } from "lucide-react"
import Link from "next/link"

const PATIENT_POINTS = [
  { icon: Mail, text: "Serial number and expected time sent to your email" },
  { icon: FileText, text: "Prescriptions and invoices as downloadable PDFs" },
  { icon: FolderHeart, text: "Health data and medical reports in one profile" },
]

const DOCTOR_POINTS = [
  { icon: ListOrdered, text: "A patient queue for each session, in serial order" },
  { icon: CalendarClock, text: "Set your weekly sessions once — they repeat every week" },
  { icon: ClipboardList, text: "Write prescriptions that reach the patient instantly" },
]

const AudienceSection = () => (
  <section className="bg-white px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-label="For patients and doctors">
    <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-2">
      <div className="flex flex-col rounded-[2rem] bg-teal-700 p-6 text-white sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-100">For patients</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Your time is worth more than a waiting room.</h2>
        <ul className="mt-8 space-y-4">
          {PATIENT_POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15"><Icon className="h-4 w-4" /></span>
              <span className="pt-1.5 text-teal-50">{text}</span>
            </li>
          ))}
        </ul>
        <div className="mt-10">
          <Button asChild size="lg" className="rounded-full bg-white text-teal-700 hover:bg-teal-50">
            <Link href="/consultation">
              Book your serial <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-col rounded-[2rem] bg-cyan-50 p-6 text-slate-900 ring-1 ring-cyan-100 sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">For doctors</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">A calmer chamber, one serial at a time.</h2>
        <ul className="mt-8 space-y-4">
          {DOCTOR_POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm"><Icon className="h-4 w-4" /></span>
              <span className="pt-1.5 text-slate-600">{text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-10 text-sm text-slate-500">Doctor accounts are set up by the clinic administration.</p>
      </div>
    </div>
  </section>
)

export default AudienceSection
