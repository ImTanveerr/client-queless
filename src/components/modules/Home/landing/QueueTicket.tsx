import { BRAND } from "@/lib/brand"
import { cn } from "@/lib/utils"
import { MapPin } from "lucide-react"

/**
 * Decorative "serial ticket" used in the hero. Illustrates how a booking looks — not real data.
 * Perforated tear line + side notches give it a physical ticket feel.
 */
const QueueTicket = ({ className }: { className?: string }) => (
  <div className={cn("relative w-full max-w-sm", className)} aria-hidden="true">
    {/* glow */}
    <div className="absolute -inset-8 rounded-[3rem] bg-teal-400/20 blur-3xl" />

    <div className="relative transition-transform duration-500 sm:rotate-[-3deg] sm:hover:rotate-0">
      {/* top part */}
      <div className="rounded-t-3xl bg-white px-5 pb-6 pt-6 text-slate-900 shadow-2xl sm:px-7 sm:pt-7">
        <div className="flex items-start justify-between">
          <div>
            <p className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500 sm:text-[11px] sm:tracking-[0.2em]">{BRAND.name} · Serial</p>
            <p className="mt-1 font-mono text-6xl font-bold leading-none tracking-tight text-slate-900 sm:text-7xl">
              #07
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Confirmed</span>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Expected at</dt>
            <dd className="text-base font-semibold sm:text-lg">6:40 PM</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Session</dt>
            <dd className="text-base font-semibold sm:text-lg">Sat 6–9 PM</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs text-slate-500">Doctor</dt>
            <dd className="font-semibold">Cardiology · Evening chamber</dd>
          </div>
        </dl>
      </div>

      {/* tear line with notches */}
      <div className="relative h-0 bg-white">
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-cyan-50" />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-cyan-50" />
        <span className="absolute inset-x-6 top-0 border-t-2 border-dashed border-slate-200" />
      </div>

      {/* stub */}
      <div className="rounded-b-3xl bg-white px-5 pb-6 pt-6 text-slate-900 shadow-2xl sm:px-7 sm:pb-7">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Now serving <strong className="font-mono text-slate-900">#05</strong>
          </span>
          <span className="font-semibold text-teal-700">2 ahead of you</span>
        </div>
        <div className="mt-2.5 flex gap-1.5">
          {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => (
            <span
              key={n}
              className={cn(
                "h-2 flex-1 rounded-full",
                n < 5 && "bg-slate-200",
                n === 5 && "bg-teal-300",
                n === 6 && "bg-teal-400",
                n === 7 && "bg-teal-600 ring-2 ring-teal-600/30 ring-offset-1",
                n > 7 && "bg-slate-100",
              )}
            />
          ))}
        </div>
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-medium text-white">
          <MapPin className="h-4 w-4 text-teal-100" />
          Arrive by 6:30 PM — skip the waiting room
        </p>
      </div>
    </div>
  </div>
)

export default QueueTicket
