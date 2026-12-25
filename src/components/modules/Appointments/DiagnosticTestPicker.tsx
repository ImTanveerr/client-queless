"use client"

import { Input } from "@/components/ui/input"
import { formatCurrency } from "@/lib/format"
import { cn } from "@/lib/utils"
import { type IDiagnosticTest } from "@/types/diagnostic.types"
import { Check, Info, Plus, Search } from "lucide-react"
import { useId, useMemo, useState } from "react"

interface DiagnosticTestPickerProps {
  catalog: IDiagnosticTest[]
  /** Tests already on the prescription (shown as added, can't be picked twice). */
  selectedIds: string[]
  onSelect: (test: IDiagnosticTest) => void
  isLoading?: boolean
  error?: boolean
}

/**
 * Browse or search the clinic's test catalog and add tests to the prescription.
 * Hovering a test (or moving to it with the arrow keys) shows its details; click or Enter adds it.
 */
const DiagnosticTestPicker = ({ catalog, selectedIds, onSelect, isLoading, error }: DiagnosticTestPickerProps) => {
  const listId = useId()
  const [search, setSearch] = useState("")
  const [activeId, setActiveId] = useState<string | null>(null)

  const matches = useMemo(() => {
    const term = search.trim().toLowerCase()
    const list = term
      ? catalog.filter((t) => `${t.name} ${t.category ?? ""}`.toLowerCase().includes(term))
      : catalog
    // Names starting with the search come first, then alphabetical.
    return [...list].sort((a, b) => {
      if (term) {
        const aStarts = a.name.toLowerCase().startsWith(term) ? 0 : 1
        const bStarts = b.name.toLowerCase().startsWith(term) ? 0 : 1
        if (aStarts !== bStarts) return aStarts - bStarts
      }
      return a.name.localeCompare(b.name)
    })
  }, [catalog, search])

  const active = matches.find((t) => t.id === activeId) ?? null
  const isSelected = (id: string) => selectedIds.includes(id)

  const pick = (test: IDiagnosticTest) => {
    if (isSelected(test.id)) return
    onSelect(test)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!matches.length) return
    const index = matches.findIndex((t) => t.id === activeId)
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      const next = index === -1 ? (step === 1 ? 0 : matches.length - 1) : (index + step + matches.length) % matches.length
      setActiveId(matches[next].id)
      document.getElementById(`${listId}-${matches[next].id}`)?.scrollIntoView({ block: "nearest" })
    } else if (event.key === "Enter") {
      event.preventDefault()
      const target = index >= 0 ? matches[index] : matches.length === 1 ? matches[0] : null
      if (target) pick(target)
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="relative border-b bg-muted/30 p-2">
        <Search className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setActiveId(null)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search tests by name or category…"
          className="bg-background pl-9"
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={activeId ? `${listId}-${activeId}` : undefined}
          aria-label="Search diagnostic tests"
        />
      </div>

      <ul id={listId} role="listbox" aria-label="Diagnostic tests" className="max-h-56 overflow-y-auto overscroll-contain py-1">
        {isLoading && <li className="px-4 py-6 text-center text-sm text-muted-foreground">Loading tests…</li>}
        {error && <li className="px-4 py-6 text-center text-sm text-destructive">Couldn&apos;t load the test list.</li>}
        {!isLoading && !error && catalog.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-muted-foreground">No tests in the catalog yet. Ask an admin to add them.</li>
        )}
        {!isLoading && !error && catalog.length > 0 && matches.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-muted-foreground">No test matches &ldquo;{search}&rdquo;.</li>
        )}
        {matches.map((test) => {
          const added = isSelected(test.id)
          return (
            <li
              key={test.id}
              id={`${listId}-${test.id}`}
              role="option"
              aria-selected={test.id === activeId}
              aria-disabled={added}
              onMouseEnter={() => setActiveId(test.id)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(test)}
              className={cn(
                "flex cursor-pointer items-center gap-3 px-3 py-2 text-sm",
                test.id === activeId && "bg-accent",
                added && "cursor-default opacity-60",
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border",
                  added ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {added ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{test.name}</span>
                {test.category && <span className="block truncate text-xs text-muted-foreground">{test.category}</span>}
              </span>
              <span className="shrink-0 tabular-nums text-sm font-medium">{formatCurrency(test.price)}</span>
            </li>
          )
        })}
      </ul>

      {/* Details of the hovered / highlighted test */}
      <div className="min-h-14 border-t bg-muted/30 px-3 py-2 text-xs" aria-live="polite">
        {active ? (
          <div className="space-y-0.5">
            <p className="font-medium text-foreground">
              {active.name} · {formatCurrency(active.price)}
            </p>
            {active.preparation && <p className="text-muted-foreground">Preparation: {active.preparation}</p>}
            {active.description && <p className="line-clamp-2 text-muted-foreground">{active.description}</p>}
            {!active.preparation && !active.description && <p className="text-muted-foreground">No special preparation.</p>}
          </div>
        ) : (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Info className="size-3.5" /> Hover a test to see its details; click to add it.
          </p>
        )}
      </div>
    </div>
  )
}

export default DiagnosticTestPicker
