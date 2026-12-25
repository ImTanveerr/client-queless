"use server"

import { runAction } from "@/lib/actionUtils"
import { httpClient } from "@/lib/axios/httpClient"
import { sendMultipart } from "@/lib/multipartRequest"
import {
  type IDiagnosticOrder,
  type IDiagnosticOrdersResponse,
  type IDiagnosticTest,
  type IDiagnosticTestPayload,
  type IPublicDiagnosticTest,
  type IVerifiedTestPayment,
} from "@/types/diagnostic.types"

const testPath = (id: string) => `/diagnostics/tests/${encodeURIComponent(id)}`

/** The test catalog. Doctors and patients get active tests only; admins get all (with usage counts). */
export const getDiagnosticTests = async (queryString = "") =>
  httpClient.get<IDiagnosticTest[]>(queryString ? `/diagnostics/tests?${queryString}` : "/diagnostics/tests")

export const createDiagnosticTestAction = async (payload: IDiagnosticTestPayload) =>
  runAction(() => httpClient.post<IDiagnosticTest>("/diagnostics/tests", payload), "Couldn't add the test")

export const updateDiagnosticTestAction = async (id: string, payload: Partial<IDiagnosticTestPayload>) =>
  runAction(() => httpClient.patch<IDiagnosticTest>(testPath(id), payload), "Couldn't update the test")

export const deleteDiagnosticTestAction = async (id: string) =>
  runAction(() => httpClient.delete<null>(testPath(id)), "Couldn't delete the test")

/** Admin: every prescription's tests and their payment status. */
export const getDiagnosticOrders = async (queryString = "") =>
  httpClient.get<IDiagnosticOrdersResponse>(queryString ? `/diagnostics/orders?${queryString}` : "/diagnostics/orders")

/** Patient: their prescribed tests, grouped by prescription. */
export const getMyDiagnosticTests = async () => httpClient.get<IDiagnosticOrder[]>("/diagnostics/my-tests")

/** Patient: a Stripe Checkout link for one prescription's tests. */
export const payForTestsAction = async (prescriptionId: string) =>
  runAction(
    () => httpClient.post<{ paymentUrl: string | null }>(`/diagnostics/my-tests/${encodeURIComponent(prescriptionId)}/checkout`, {}),
    "Couldn't start the payment",
  )

/** Patient: confirm a finished checkout with Stripe (when the webhook hasn't arrived yet). */
export const verifyTestPaymentAction = async (sessionId: string) =>
  runAction(
    () => httpClient.get<IVerifiedTestPayment>(`/diagnostics/verify-session/${encodeURIComponent(sessionId)}`),
    "Couldn't confirm the payment",
  )

const orderPath = (prescriptionId: string, action: string) =>
  `/diagnostics/orders/${encodeURIComponent(prescriptionId)}/${action}`
const orderedTestPath = (testId: string, action: string) =>
  `/diagnostics/ordered-tests/${encodeURIComponent(testId)}/${action}`

/** Public price list (no sign-in). Cached for a few minutes; empty if the API can't be reached. */
export const getPublicDiagnosticCatalog = async (): Promise<IPublicDiagnosticTest[] | null> => {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/diagnostics/catalog`, { next: { revalidate: 300 } })
    const body = await res.json().catch(() => null)
    return res.ok && Array.isArray(body?.data) ? body.data : null
  } catch {
    return null
  }
}

/** Admin: the patient paid at the counter. Emails the invoice. */
export const recordTestCashPaymentAction = async (prescriptionId: string, note?: string) =>
  runAction(() => httpClient.post<{ emailed: boolean }>(orderPath(prescriptionId, "record-cash"), { note }), "Couldn't record the payment")

/** Admin: full refund (card back through Stripe; cash handed back at the counter). */
export const refundTestPaymentAction = async (prescriptionId: string, reason: string) =>
  runAction(() => httpClient.post<{ emailed: boolean }>(orderPath(prescriptionId, "refund"), { reason }), "Couldn't refund the payment")

export const resendTestInvoiceAction = async (prescriptionId: string) =>
  runAction(() => httpClient.post<null>(orderPath(prescriptionId, "resend-invoice"), {}), "Couldn't send the invoice")

/** Admin: mark a test's sample collected (or undo it). Uploading a report marks it ready. */
export const setOrderedTestStatusAction = async (testId: string, status: "ORDERED" | "SAMPLE_COLLECTED") =>
  runAction(() => httpClient.patch<unknown>(orderedTestPath(testId, "status"), { status }), "Couldn't update the test")

/** Admin: formData has one `report` file (PDF or image, up to 10 MB). */
export const uploadTestReportAction = async (testId: string, formData: FormData) =>
  sendMultipart<unknown>("POST", orderedTestPath(testId, "report"), formData, "Couldn't upload the report")

export const removeTestReportAction = async (testId: string) =>
  runAction(() => httpClient.delete<unknown>(orderedTestPath(testId, "report")), "Couldn't remove the report")
