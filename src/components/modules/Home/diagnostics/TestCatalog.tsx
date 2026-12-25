"use client"

import { Input } from "@/components/ui/input"
import { formatCurrency } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Clock3, FlaskConical, HeartPulse, Droplets, ScanLine, Search, TestTube2, X, type LucideIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { type IPublicDiagnosticTest } from "@/types/diagnostic.types"

const CATEGORY_STYLE: Record<string, { icon: LucideIcon; tone: string }> = {
  Blood: { icon: Droplets, tone: "bg-rose-50 text-rose-700 ring-rose-100" },
  Urine: { icon: TestTube2, tone: "bg-amber-50 text-amber-700 ring-amber-100" },
  Imaging: { icon: ScanLine, tone: "bg-sky-50 text-sky-700 ring-sky-100" },
  Cardiac: { icon: HeartPulse, tone: "bg-violet-50 text-violet-700 ring-violet-100" },
}
const FALLBACK = { icon: FlaskConical, tone: "bg-teal-50 text-teal-700 ring-teal-100" }
const styleOf = (category: string | null) => CATEGORY_STYLE[category ?? ""] ?? FALLBACK

const ALL = "All"

/** Searchable list of tests with category filters. Pure presentation: no booking from here. */
const TestCatalog = ({ tests }: { tests: IPublicDiagnosticTest[] }) => {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState(ALL)

  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    tests.forEach((t) => counts.set(t.category ?? "Other", (counts.get(t.category ?? "Other") ?? 0) + 1))
    return [[ALL, tests.length] as const, ...counts.entries()]
  }, [tests])

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    return tests.filter(
      (t) =>
        (category === ALL || (t.category ?? "Other") === category) &&
        (!term || `${t.name} ${t.description ?? ""} ${t.category ?? ""}`.toLowerCase().includes(term)),
    )
  }, [tests, query, category])

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tests, e.g. sugar, thyroid, x-ray"
            className="h-11 rounded-full bg-white pl-10 pr-10"
            aria-label="Search tests"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0 md:pb-0" role="tablist" aria-label="Test categories">
          {categories.map(([name, count]) => {
            const active = category === name
            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(name)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium ring-1 transition-colors",
                  active ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50",
                )}
              >
                {name}
                <span className={cn("text-xs tabular-nums", active ? "text-teal-100" : "text-slate-500")}>{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {visible.length ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((test) => {
            const { icon: Icon, tone } = styleOf(test.category)
            return (
              <li
                key={test.id}
                className="group flex flex-col rounded-3xl bg-white p-5 ring-1 ring-slate-200 transition-shadow hover:shadow-xl hover:shadow-slate-900/5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1", tone)}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{test.category ?? "Other"}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold leading-snug text-slate-900">{test.name}</h3>
                {test.description && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{test.description}</p>}

                <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                  {test.preparation ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                      <Clock3 className="h-3.5 w-3.5" />
                      {test.preparation}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">No preparation needed</span>
                  )}
                  <span className="shrink-0 text-lg font-bold tabular-nums text-slate-900">{formatCurrency(test.price)}</span>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="font-medium text-slate-900">No tests match “{query}”.</p>
          <p className="mt-1 text-sm text-slate-500">Try another name, or ask your doctor which test you need.</p>
        </div>
      )}
    </div>
  )
}

export default TestCatalog
