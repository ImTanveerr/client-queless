"use server"

import { runAction } from "@/lib/actionUtils"
import { httpClient } from "@/lib/axios/httpClient"
import {
  type IAdminPayment,
  type IAdminPaymentDetails,
  type IPaymentSummary,
  type IRefundPaymentPayload,
} from "@/types/payment.types"

const paymentPath = (id: string) => `/payments/${encodeURIComponent(id)}`

/** Admin: paginated payments (searchTerm, page, limit, sortBy, sortOrder, status, method, appointment.status, needsAttention). */
export const getPayments = async (queryString: string) =>
  httpClient.get<IAdminPayment[]>(queryString ? `/payments?${queryString}` : "/payments")

export const getPaymentSummary = async () => httpClient.get<IPaymentSummary>("/payments/summary")

export const getPaymentByIdAction = async (id: string) =>
  runAction(() => httpClient.get<IAdminPaymentDetails>(paymentPath(id)), "Failed to load payment")

/** Ask Stripe for the current state and record it (missed webhooks, dashboard refunds). */
export const syncPaymentAction = async (id: string) =>
  runAction(() => httpClient.post<IAdminPaymentDetails>(`${paymentPath(id)}/sync`, {}), "Couldn't check with Stripe")

export const recordCashPaymentAction = async (id: string, note?: string) =>
  runAction(
    () => httpClient.post<IAdminPaymentDetails>(`${paymentPath(id)}/record-cash`, note ? { note } : {}),
    "Couldn't record the cash payment",
  )

export const refundPaymentAction = async (id: string, payload: IRefundPaymentPayload) =>
  runAction(() => httpClient.post<IAdminPaymentDetails>(`${paymentPath(id)}/refund`, payload), "Couldn't refund the payment")

export const resendInvoiceAction = async (id: string) =>
  runAction(() => httpClient.post<null>(`${paymentPath(id)}/resend-invoice`, {}), "Couldn't send the invoice")
