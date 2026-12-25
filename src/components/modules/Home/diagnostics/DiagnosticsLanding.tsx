import { type IPublicDiagnosticTest } from "@/types/diagnostic.types"
import { ClipboardList, CreditCard, Droplets, FileHeart, FlaskConical, Info, Moon, ScanLine, Stethoscope, Ticket } from "lucide-react"
import TestCatalog from "./TestCatalog"

const STEPS = [
  {
    icon: Stethoscope,
    title: "Your doctor orders tests",
    text: "During your visit, the doctor adds the tests you need to your prescription — with notes on anything special.",
  },
  {
    icon: CreditCard,
    title: "Pay in one go",
    text: "All tests from a prescription appear together in your dashboard. Pay online by card, or pay at the lab.",
  },
  {
    icon: Ticket,
    title: "Visit the lab",
    text: "Follow the preparation notes, show your prescription at the lab and give your samples.",
  },
  {
    icon: FileHeart,
    title: "Get your reports online",
    text: "You're notified when your sample is collected and when each report is ready. Open it from your dashboard; your doctor sees it at the follow-up.",
  },
]

const TIPS = [
  { icon: Moon, title: "Fasting tests", text: "Sugar and lipid tests need 8–12 hours without food. Plain water is fine. Book an early slot." },
  { icon: Droplets, title: "Urine samples", text: "Collect the first urine of the morning in the clean container from the lab." },
  { icon: ScanLine, title: "Ultrasound", text: "Drink water and don't empty your bladder for an hour before an abdominal scan." },
  { icon: ClipboardList, title: "Bring your list", text: "Bring your prescription and a list of the medicines you take — some affect results." },
]

const FAQ = [
  {
    q: "Do I need a prescription?",
    a: "Yes. Tests are ordered by your doctor during a visit, so the results go back to someone who can act on them. Book a doctor first if you don't have one.",
  },
  {
    q: "Where do I see the tests I've been prescribed?",
    a: "Sign in and open Dashboard → Diagnostic Tests. Each prescription shows its tests, the total, whether it's paid, each test's progress and its report.",
  },
  {
    q: "Can I pay at the lab instead of online?",
    a: "Yes. Pay in cash at the lab counter and you'll get the same invoice by email. Paying online beforehand just means one less queue on the day.",
  },
  {
    q: "Are the prices on this page final?",
    a: "Yes, these are the clinic's current prices. You pay the price shown when your doctor prescribes the test, even if the list changes later.",
  },
  {
    q: "Can I get a refund?",
    a: "If your tests are cancelled before they're done, the clinic can refund the full amount: back to your card for online payments, or in cash at the counter.",
  },
]

/** `tests` is the live price list; null when it couldn't be loaded. */
const DiagnosticsLanding = ({ tests }: { tests: IPublicDiagnosticTest[] | null }) => (
  <>
    {/* How it works */}
    <section className="bg-white px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-labelledby="dx-steps">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Diagnostics · How it works</p>
        <h1 id="dx-steps" className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Lab tests, from prescription to report
        </h1>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative overflow-hidden rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200">
              <span className="pointer-events-none absolute -right-1 -top-5 font-mono text-[6rem] font-bold leading-none text-slate-200/70" aria-hidden="true">
                {i + 1}
              </span>
              <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="relative mt-5 font-semibold text-slate-900">{title}</h2>
              <p className="relative mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>

    {/* Catalog */}
    <section id="tests" className="scroll-mt-20 bg-teal-50/60 px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-labelledby="dx-catalog">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Tests &amp; scans</p>
            <h2 id="dx-catalog" className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">What we test</h2>
          </div>
          <p className="inline-flex max-w-sm items-start gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            Current prices in Bangladeshi taka. Tests are ordered by your doctor; the price is fixed when they&apos;re prescribed.
          </p>
        </div>
        {tests && tests.length > 0 ? (
          <TestCatalog tests={tests} />
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <FlaskConical className="mx-auto h-8 w-8 text-teal-600" />
            <p className="mt-3 font-medium text-slate-900">
              {tests ? "The test list is being prepared." : "The price list couldn't be loaded right now."}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {tests ? "Check back soon, or ask your doctor which tests you need." : "Please refresh the page in a moment."}
            </p>
          </div>
        )}
      </div>
    </section>

    {/* Preparation + FAQ */}
    <section className="bg-white px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-labelledby="dx-prep">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Before you go</p>
          <h2 id="dx-prep" className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Get it right the first time</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {TIPS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
                <Icon className="h-5 w-5 text-teal-600" />
                <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Questions</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Good to know</h2>
          <div className="mt-8 divide-y divide-slate-200 rounded-3xl bg-white ring-1 ring-slate-200">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group px-5 py-4 sm:px-6 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-slate-900">
                  {q}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>

  </>
)

export default DiagnosticsLanding
