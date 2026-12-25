import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const APPOINTMENT_STATUS_STYLES: Record<string, string> = {
  SCHEDULED: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  INPROGRESS: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  CANCELED: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
};

const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Scheduled",
  INPROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELED: "Canceled",
};

export const AppointmentStatusBadge = ({ status }: { status?: string | null }) => {
  if (!status) return <span className="text-sm text-muted-foreground">-</span>;

  return (
    <Badge variant="outline" className={cn("border-transparent", APPOINTMENT_STATUS_STYLES[status])}>
      {APPOINTMENT_STATUS_LABELS[status] ?? status}
    </Badge>
  );
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  PAID: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  REFUNDED: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PAID: "Paid",
  UNPAID: "Unpaid",
  REFUNDED: "Refunded",
};

export const PaymentStatusBadge = ({ status }: { status?: string | null }) => {
  if (!status) return <span className="text-sm text-muted-foreground">-</span>;

  return (
    <Badge
      variant="outline"
      className={cn("border-transparent", PAYMENT_STATUS_STYLES[status] ?? "bg-muted text-muted-foreground")}
    >
      {PAYMENT_STATUS_LABELS[status] ?? status}
    </Badge>
  );
};
