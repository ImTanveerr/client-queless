"use client"

import ConfirmActionDialog from "@/components/shared/ConfirmActionDialog"
import PageHeader from "@/components/shared/PageHeader"
import { QueryError } from "@/components/shared/QueryStatus"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatCurrency, formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  deleteDiagnosticTestAction,
  getDiagnosticOrders,
  getDiagnosticTests,
  updateDiagnosticTestAction,
} from "@/services/diagnostic.services"
import { type IDiagnosticTest } from "@/types/diagnostic.types"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ChevronRight, FlaskConical, Pencil, Plus, Power, Search, Trash2 } from "lucide-react"
import { useDeferredValue, useMemo, useState } from "react"
import { toast } from "sonner"
import DiagnosticTestFormDialog from "./DiagnosticTestFormDialog"
import OrderDetailsDialog, { PaymentBadge } from "./OrderDetailsDialog"

type View = "catalog" | "orders"
type StatusFilter = "all" | "active" | "inactive"
type OrderFilter = "all" | "UNPAID" | "PAID" | "AWAITING_REPORT" | "REFUNDED"

const dr = (name: string) => (/^dr\.?\s/i.test(name) ? name : `Dr. ${name}`)

const Segmented = <T extends string>({ value, options, onChange, label }: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
}) => (
  <div role="group" aria-label={label} className="inline-flex rounded-lg border bg-muted/40 p-0.5">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={value === option.value}
        onClick={() => onChange(option.value)}
        className={cn(
          "rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          value === option.value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
)

const CatalogView = () => {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [editing, setEditing] = useState<IDiagnosticTest | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState<IDiagnosticTest | null>(null)
  const [toggling, setToggling] = useState<string | null>(null)

  const { data: response, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["diagnostic-tests", "admin"],
    queryFn: () => getDiagnosticTests(),
  })
  const all = useMemo(() => response?.data ?? [], [response])
  const categories = useMemo(
    () => [...new Set(all.map((t) => t.category).filter((c): c is string => !!c))].sort(),
    [all],
  )

  const tests = useMemo(() => {
    const term = search.trim().toLowerCase()
    return all.filter((t) => {
      if (statusFilter === "active" && !t.isActive) return false
      if (statusFilter === "inactive" && t.isActive) return false
      return !term || `${t.name} ${t.category ?? ""}`.toLowerCase().includes(term)
    })
  }, [all, search, statusFilter])

  const toggleActive = async (test: IDiagnosticTest) => {
    setToggling(test.id)
    const result = await updateDiagnosticTestAction(test.id, { isActive: !test.isActive })
    setToggling(null)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    toast.success(test.isActive ? `${test.name} deactivated` : `${test.name} is active again`)
    void queryClient.invalidateQueries({ queryKey: ["diagnostic-tests"] })
  }

  const openForm = (test: IDiagnosticTest | null) => {
    setEditing(test)
    setFormOpen(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tests…" className="pl-9" aria-label="Search tests" />
          </div>
          <Segmented
            label="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[{ value: "all", label: "All" }, { value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]}
          />
        </div>
        <Button onClick={() => openForm(null)}>
          <Plus className="size-4" /> Add test
        </Button>
      </div>

      {error && <QueryError onRetry={() => void refetch()} retrying={isRefetching} />}
      {isLoading && <Skeleton className="h-72 rounded-xl" />}

      {!isLoading && !error && all.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <FlaskConical className="size-10 text-muted-foreground" />
            <div>
              <p className="font-medium">No tests yet</p>
              <p className="text-sm text-muted-foreground">Add the tests your clinic offers so doctors can prescribe them.</p>
            </div>
            <Button onClick={() => openForm(null)}><Plus className="size-4" /> Add the first test</Button>
          </CardContent>
        </Card>
      )}

      {all.length > 0 && (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>Test</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Prescribed</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tests.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">No tests match.</TableCell>
                </TableRow>
              )}
              {tests.map((test) => {
                const used = test._count?.prescriptionTests ?? 0
                return (
                  <TableRow key={test.id} className={cn(!test.isActive && "text-muted-foreground")}>
                    <TableCell className="max-w-72 whitespace-normal">
                      <p className="font-medium text-foreground">{test.name}</p>
                      {test.preparation && <p className="text-xs text-muted-foreground">Prep: {test.preparation}</p>}
                    </TableCell>
                    <TableCell>{test.category ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(test.price)}</TableCell>
                    <TableCell className="text-right tabular-nums">{used}</TableCell>
                    <TableCell>
                      {test.isActive ? <Badge className="bg-emerald-600 text-white">Active</Badge> : <Badge variant="secondary">Inactive</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" aria-label={`Edit ${test.name}`} onClick={() => openForm(test)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={test.isActive ? `Deactivate ${test.name}` : `Activate ${test.name}`}
                          title={test.isActive ? "Deactivate" : "Activate"}
                          disabled={toggling === test.id}
                          onClick={() => void toggleActive(test)}
                        >
                          <Power className={cn("size-4", test.isActive ? "text-emerald-600" : "")} />
                        </Button>
                        {used > 0 ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span tabIndex={0}>
                                <Button size="icon" variant="ghost" disabled aria-label={`${test.name} can't be deleted`}>
                                  <Trash2 className="size-4" />
                                </Button>
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>On {used} prescription(s): deactivate it instead</TooltipContent>
                          </Tooltip>
                        ) : (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="hover:text-destructive"
                            aria-label={`Delete ${test.name}`}
                            onClick={() => setDeleting(test)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <DiagnosticTestFormDialog open={formOpen} onOpenChange={setFormOpen} test={editing} categories={categories} />
      <ConfirmActionDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete test"
        description={<>Delete <strong>{deleting?.name}</strong> from the catalog? This can&apos;t be undone.</>}
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        destructive
        action={async () => {
          const result = await deleteDiagnosticTestAction(deleting!.id)
          return result.success ? { success: true as const, message: "Test deleted" } : result
        }}
        invalidateKeys={[["diagnostic-tests"]]}
        successMessage="Test deleted"
      />
    </div>
  )
}

const OrdersView = () => {
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<OrderFilter>("all")
  const deferredSearch = useDeferredValue(search.trim())
  const queryString = new URLSearchParams({
    ...(filter !== "all" ? { status: filter } : {}),
    ...(deferredSearch ? { searchTerm: deferredSearch } : {}),
  }).toString()

  const { data: response, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["diagnostic-orders", queryString],
    queryFn: () => getDiagnosticOrders(queryString),
    placeholderData: (previous) => previous,
  })
  const orders = response?.data?.orders ?? []
  const summary = response?.data?.summary
  // Look the open order up in the latest data, so the dialog updates after each action.
  const [openId, setOpenId] = useState<string | null>(null)
  const openOrder = orders.find((o) => o.prescriptionId === openId) ?? null

  return (
    <div className="space-y-4">
      {summary && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">Collected for tests</p>
            <p className="text-2xl font-bold tabular-nums">{formatCurrency(summary.paid.amount)}</p>
            <p className="text-xs text-muted-foreground">{summary.paid.count} paid prescription(s)</p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">Awaiting payment</p>
            <p className="text-2xl font-bold tabular-nums">{formatCurrency(summary.unpaid.amount)}</p>
            <p className="text-xs text-muted-foreground">{summary.unpaid.count} unpaid prescription(s)</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Patient, doctor or test…" className="pl-9" aria-label="Search orders" />
        </div>
        <Segmented
          label="Filter by payment"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "UNPAID", label: "Unpaid" },
            { value: "PAID", label: "Paid" },
            { value: "AWAITING_REPORT", label: "Awaiting reports" },
            { value: "REFUNDED", label: "Refunded" },
          ]}
        />
      </div>

      {error && <QueryError onRetry={() => void refetch()} retrying={isRefetching} />}
      {isLoading && <Skeleton className="h-72 rounded-xl" />}

      {!isLoading && !error && (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Tests</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Reports</TableHead>
                <TableHead className="w-10"><span className="sr-only">Open</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">No test orders found.</TableCell>
                </TableRow>
              )}
              {orders.map((order) => (
                <TableRow
                  key={order.prescriptionId}
                  className="cursor-pointer"
                  onClick={() => setOpenId(order.prescriptionId)}
                >
                  <TableCell>
                    <p className="font-medium">{order.patient?.name}</p>
                    <p className="text-xs text-muted-foreground">{order.patient?.email}</p>
                  </TableCell>
                  <TableCell>
                    <p>{dr(order.doctor.name)}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(order.prescribedAt)}</p>
                  </TableCell>
                  <TableCell className="max-w-80 whitespace-normal text-sm">{order.tests.map((t) => t.name).join(", ")}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(order.total)}</TableCell>
                  <TableCell>
                    <PaymentBadge order={order} />
                    {order.status === "PAID" && order.payment?.paidAt && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDate(order.payment.paidAt)}
                        {order.payment.method === "CASH" ? " · cash" : " · card"}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-sm tabular-nums">
                    {order.status === "REFUNDED" ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <span className={cn(order.tests.every((t) => t.status === "REPORT_READY") && "font-medium text-emerald-700 dark:text-emerald-400")}>
                        {order.tests.filter((t) => t.status === "REPORT_READY").length}/{order.tests.length} ready
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Manage tests for ${order.patient?.name ?? "patient"}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setOpenId(order.prescriptionId)
                      }}
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <OrderDetailsDialog order={openOrder} onOpenChange={(open) => !open && setOpenId(null)} />
    </div>
  )
}

const DiagnosticsManagement = () => {
  const [view, setView] = useState<View>("catalog")
  return (
    <div>
      <PageHeader
        title="Diagnostic Tests"
        description="The tests your clinic offers and their prices, payments, and the lab's progress with reports."
      />
      <div className="mb-5">
        <Segmented
          label="Section"
          value={view}
          onChange={setView}
          options={[{ value: "catalog", label: "Test catalog" }, { value: "orders", label: "Test orders" }]}
        />
      </div>
      {view === "catalog" ? <CatalogView /> : <OrdersView />}
    </div>
  )
}

export default DiagnosticsManagement
