export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  CARD: "Card (Stripe)",
  CASH: "Cash",
}

/** Query keys to refresh after any payment action. */
export const PAYMENT_QUERY_KEYS = [["payments"], ["payment-summary"], ["payment"], ["dashboard-stats"], ["patient"]]
