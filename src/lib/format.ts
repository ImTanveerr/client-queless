import { format } from "date-fns";

const bdt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

/** The backend charges in BDT. */
export const formatCurrency = (amount?: number | null) => bdt.format(amount || 0);

export const formatDate = (value?: string | Date | null, pattern = "MMM dd, yyyy") => {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : format(date, pattern);
};

export const formatDateTime = (value?: string | Date | null) => formatDate(value, "MMM dd, yyyy • hh:mm a");
