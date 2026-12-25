"use client"

import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/shared/cell/AppointmentStatusBadge"
import DateCell from "@/components/shared/cell/DateCell"
import UserInfoCell from "@/components/shared/cell/UserInfoCell"
import PageHeader from "@/components/shared/PageHeader"
import DataTable from "@/components/shared/table/DataTable"
import { type DataTableFilterConfig, type DataTableFilterValues } from "@/components/shared/table/DataTableFilters"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useRowActionModalState } from "@/hooks/useRowActionModalState"
import { useServerManagedDataTable } from "@/hooks/useServerManagedDataTable"
import { serverManagedFilter, useServerManagedDataTableFilters } from "@/hooks/useServerManagedDataTableFilters"
import { useServerManagedDataTableSearch } from "@/hooks/useServerManagedDataTableSearch"
import { formatClinicDateTime } from "@/lib/clinicTime"
import { formatCurrency } from "@/lib/format"
import { cn } from "@/lib/utils"
import { getPayments, getPaymentSummary } from "@/services/payment.services"
import { type PaginationMeta } from "@/types/api.types"
import { type IAdminPayment } from "@/types/payment.types"
import { useQuery } from "@tanstack/react-query"
import { type ColumnDef } from "@tanstack/react-table"
import { AlertTriangle, Banknote, CircleDollarSign, Clock, Undo2, type LucideIcon } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import PaymentDetailsDialog from "./PaymentDetailsDialog"
import { PAYMENT_METHOD_LABEL } from "./paymentLabels"
import RecordCashDialog from "./RecordCashDialog"
import RefundPaymentDialog from "./RefundPaymentDialog"

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 10
const STATUS_KEY = "status"
const METHOD_KEY = "method"
const APPOINTMENT_STATUS_KEY = "appointment.status"
const ATTENTION_KEY = "needsAttention"

const FILTER_DEFINITIONS = [
  serverManagedFilter.single(STATUS_KEY),
  serverManagedFilter.single(METHOD_KEY),
  serverManagedFilter.single(APPOINTMENT_STATUS_KEY),
  serverManagedFilter.single(ATTENTION_KEY),
]

const FILTER_CONFIGS: DataTableFilterConfig[] = [
  {
    id: STATUS_KEY,
    label: "Payment",
    type: "single-select",
    options: [
      { label: "Paid", value: "PAID" },
      { label: "Unpaid", value: "UNPAID" },
      { label: "Refunded", value: "REFUNDED" },
    ],
  },
  {
    id: METHOD_KEY,
    label: "Method",
    type: "single-select",
    options: [
      { label: "Card (Stripe)", value: "CARD" },
      { label: "Cash", value: "CASH" },
    ],
  },
  {
    id: APPOINTMENT_STATUS_KEY,
    label: "Appointment",
    type: "single-select",
    options: [
      { label: "Scheduled", value: "SCHEDULED" },
      { label: "In progress", value: "INPROGRESS" },
      { label: "Completed", value: "COMPLETED" },
      { label: "Canceled", value: "CANCELED" },
    ],
  },
  {
    id: ATTENTION_KEY,
    label: "Attention",
    type: "single-select",
    options: [{ label: "Refund owed", value: "true" }],
  },
]

const needsRefund = (payment: IAdminPayment) => payment.status === "PAID" && payment.appointment.status === "CANCELED"

interface SummaryCardProps {
  label: string
  amount: number
  count: number
  hint: string
  icon: LucideIcon
  tone?: "default" | "warning"
  active?: boolean
  onClick?: () => void
}

const SummaryCard = ({ label, amount, count, hint, icon: Icon, tone = "default", active, onClick }: SummaryCardProps) => {
  const warn = tone === "warning" && count > 0
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        "min-w-0 rounded-2xl border bg-card p-3 text-left transition-colors sm:p-4 enabled:hover:bg-muted/50 disabled:cursor-default",
        warn && "border-destructive/50 bg-destructive/5",
        active && "ring-2 ring-primary",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
        <Icon className={cn("size-4 shrink-0", warn ? "text-destructive" : "text-muted-foreground")} />
      </div>
      <p className="mt-1 truncate text-lg font-bold tabular-nums sm:text-2xl">{formatCurrency(amount)}</p>
      <p className={cn("line-clamp-2 text-[11px] sm:text-xs", warn ? "font-medium text-destructive" : "text-muted-foreground")}>
        {count} {count === 1 ? "payment" : "payments"} · {hint}
      </p>
    </button>
  )
}

/** Admin-only: every appointment payment, with refunds, cash collection and Stripe checks. */
const PaymentsTable = ({ initialQueryString }: { initialQueryString: string }) => {
  const searchParams = useSearchParams()
  const [refundTarget, setRefundTarget] = useState<IAdminPayment | null>(null)
  const [cashTarget, setCashTarget] = useState<IAdminPayment | null>(null)

  const { viewingItem, isViewDialogOpen, onViewOpenChange, tableActions } = useRowActionModalState<IAdminPayment>({
    enableEdit: false,
    enableDelete: false,
  })

  const {
    queryStringFromUrl,
    optimisticSortingState,
    optimisticPaginationState,
    isRouteRefreshPending,
    updateParams,
    handleSortingChange,
    handlePaginationChange,
  } = useServerManagedDataTable({ searchParams, defaultPage: DEFAULT_PAGE, defaultLimit: DEFAULT_LIMIT })

  const queryString = queryStringFromUrl || initialQueryString

  const { searchTermFromUrl, handleDebouncedSearchChange } = useServerManagedDataTableSearch({ searchParams, updateParams })

  const { filterValues, handleFilterChange, clearAllFilters } = useServerManagedDataTableFilters({
    searchParams,
    definitions: FILTER_DEFINITIONS,
    updateParams,
  })

  const { data: response, isLoading, isFetching } = useQuery({
    queryKey: ["payments", queryString],
    queryFn: () => getPayments(queryString),
  })

  const { data: summaryResponse, isLoading: summaryLoading } = useQuery({
    queryKey: ["payment-summary"],
    queryFn: getPaymentSummary,
  })
  const summary = summaryResponse?.data

  const payments = response?.data ?? []
  const meta: PaginationMeta | undefined = response?.meta

  const filterValuesForTable = useMemo<DataTableFilterValues>(
    () => ({
      [STATUS_KEY]: filterValues[STATUS_KEY],
      [METHOD_KEY]: filterValues[METHOD_KEY],
      [APPOINTMENT_STATUS_KEY]: filterValues[APPOINTMENT_STATUS_KEY],
      [ATTENTION_KEY]: filterValues[ATTENTION_KEY],
    }),
    [filterValues],
  )

  /** Summary cards act as quick filters; clicking the active one clears it. */
  const quickFilter = (key: string, value: string) => {
    const turningOn = filterValues[key] !== value
    // One URL update: clear every payment filter, then set this one.
    updateParams(
      (params) => {
        FILTER_DEFINITIONS.forEach((definition) => params.delete(definition.queryKey))
        if (turningOn) params.set(key, value)
      },
      { resetPage: true },
    )
  }

  const columns = useMemo<ColumnDef<IAdminPayment>[]>(
    () => [
      {
        id: "patient",
        header: "Patient",
        enableSorting: false,
        cell: ({ row }) => {
          const { patient } = row.original.appointment
          return <UserInfoCell name={patient.name} email={patient.email} profilePhoto={patient.profilePhoto ?? undefined} />
        },
      },
      {
        id: "doctor",
        header: "Doctor",
        enableSorting: false,
        cell: ({ row }) => <span className="text-sm">{row.original.appointment.doctor.name}</span>,
      },
      {
        id: "appointment",
        header: "Appointment",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-col items-start gap-1">
            <span className="whitespace-nowrap text-sm">{formatClinicDateTime(row.original.appointment.expectedTime)}</span>
            <AppointmentStatusBadge status={row.original.appointment.status} />
          </div>
        ),
      },
      {
        id: "amount",
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => <span className="font-medium tabular-nums">{formatCurrency(row.original.amount)}</span>,
      },
      {
        id: "status",
        header: "Payment",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-col items-start gap-1">
            <div className="flex flex-wrap items-center gap-1">
              <PaymentStatusBadge status={row.original.status} />
              {needsRefund(row.original) && (
                <Badge variant="destructive" className="gap-1">
                  <AlertTriangle className="size-3" /> Refund owed
                </Badge>
              )}
            </div>
            {row.original.method && (
              <span className="text-xs text-muted-foreground">{PAYMENT_METHOD_LABEL[row.original.method]}</span>
            )}
          </div>
        ),
      },
      {
        id: "paidAt",
        accessorKey: "paidAt",
        header: "Paid on",
        cell: ({ row }) =>
          row.original.paidAt ? <DateCell date={row.original.paidAt} /> : <span className="text-xs text-muted-foreground">—</span>,
      },
      {
        id: "quick",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const payment = row.original
          if (needsRefund(payment)) {
            return (
              <Button size="sm" variant="destructive" onClick={() => setRefundTarget(payment)}>
                <Undo2 className="size-4" /> Refund
              </Button>
            )
          }
          if (payment.status === "UNPAID" && payment.appointment.status !== "CANCELED") {
            return (
              <Button size="sm" variant="outline" onClick={() => setCashTarget(payment)}>
                <Banknote className="size-4" /> Cash
              </Button>
            )
          }
          return null
        },
      },
    ],
    [],
  )

  return (
    <>
      <PageHeader
        eyebrow="Hospital management"
        title="Payments"
        description="Every appointment payment. Refund patients, record cash paid at the counter, and check card payments with Stripe."
      />

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {summaryLoading || !summary ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-24 rounded-2xl" />)
        ) : (
          <>
            <SummaryCard
              label="Collected"
              amount={summary.collected.amount}
              count={summary.collected.count}
              hint={`${formatCurrency(summary.cash.amount)} in cash`}
              icon={CircleDollarSign}
              active={filterValues[STATUS_KEY] === "PAID"}
              onClick={() => quickFilter(STATUS_KEY, "PAID")}
            />
            <SummaryCard
              label="Due"
              amount={summary.due.amount}
              count={summary.due.count}
              hint="unpaid upcoming visits"
              icon={Clock}
              active={filterValues[STATUS_KEY] === "UNPAID"}
              onClick={() => quickFilter(STATUS_KEY, "UNPAID")}
            />
            <SummaryCard
              label="Refund owed"
              amount={summary.needsRefund.amount}
              count={summary.needsRefund.count}
              hint="paid, then cancelled"
              icon={AlertTriangle}
              tone="warning"
              active={filterValues[ATTENTION_KEY] === "true"}
              onClick={() => quickFilter(ATTENTION_KEY, "true")}
            />
            <SummaryCard
              label="Refunded"
              amount={summary.refunded.amount}
              count={summary.refunded.count}
              hint="returned to patients"
              icon={Undo2}
              active={filterValues[STATUS_KEY] === "REFUNDED"}
              onClick={() => quickFilter(STATUS_KEY, "REFUNDED")}
            />
          </>
        )}
      </div>

      <DataTable
        data={payments}
        columns={columns}
        isLoading={isLoading || isFetching || isRouteRefreshPending}
        emptyMessage="No payments found."
        sorting={{ state: optimisticSortingState, onSortingChange: handleSortingChange }}
        pagination={{ state: optimisticPaginationState, onPaginationChange: handlePaginationChange }}
        search={{
          initialValue: searchTermFromUrl,
          placeholder: "Search patient, doctor, token, or paste a transaction id...",
          debounceMs: 700,
          onDebouncedChange: handleDebouncedSearchChange,
        }}
        filters={{
          configs: FILTER_CONFIGS,
          values: filterValuesForTable,
          onFilterChange: handleFilterChange,
          onClearAll: clearAllFilters,
        }}
        meta={meta}
        actions={tableActions}
      />

      <PaymentDetailsDialog
        open={isViewDialogOpen}
        onOpenChange={onViewOpenChange}
        paymentId={viewingItem?.id}
        onRefund={(payment) => {
          onViewOpenChange(false)
          setRefundTarget(payment)
        }}
        onRecordCash={(payment) => {
          onViewOpenChange(false)
          setCashTarget(payment)
        }}
      />

      <RefundPaymentDialog payment={refundTarget} onOpenChange={(open) => !open && setRefundTarget(null)} />
      <RecordCashDialog payment={cashTarget} onOpenChange={(open) => !open && setCashTarget(null)} />
    </>
  )
}

export default PaymentsTable
