"use server"

import { runAction } from "@/lib/actionUtils"
import { httpClient } from "@/lib/axios/httpClient"
import {
  type IAppointment,
  type IBookAppointmentPayload,
  type IBookAppointmentResult,
  type IInitiatePaymentResult,
} from "@/types/appointment.types"

export const bookAppointment = async (payload: IBookAppointmentPayload) => {
  try {
    return await httpClient.post<IBookAppointmentResult>("/appointments/book-appointment", payload)
  } catch (error) {
    throw error
  }
}

export const bookAppointmentWithPayLater = async (payload: IBookAppointmentPayload) => {
  try {
    return await httpClient.post<IBookAppointmentResult>(
      "/appointments/book-appointment-with-pay-later",
      payload,
    )
  } catch (error) {
    throw error
  }
}

export const initiateAppointmentPayment = async (appointmentId: string) => {
  try {
    return await httpClient.post<IInitiatePaymentResult>(
      `/appointments/initiate-payment/${appointmentId}`,
      {},
    )
  } catch (error) {
    throw error
  }
}

export const getMyAppointments = async () => {
  try {
    return await httpClient.get<IAppointment[]>("/appointments/my-appointments")
  } catch (error) {
    throw error
  }
}

export const getMySingleAppointment = async (appointmentId: string) => {
  try {
    return await httpClient.get<IAppointment>(`/appointments/my-single-appointment/${appointmentId}`)
  } catch (error) {
    throw error
  }
}

/** Admin: every appointment in the system (includes doctor, patient, payment) */
export const getAllAppointments = async () => {
  return await httpClient.get<IAppointment[]>("/appointments/all-appointments")
}

/** Patient: cancel. Doctor: SCHEDULED → INPROGRESS → COMPLETED / CANCELED. Admin: any. */
export const changeAppointmentStatusAction = async (id: string, status: string) =>
  runAction(
    () => httpClient.patch<IAppointment>(`/appointments/change-appointment-status/${id}`, { status }),
    "Failed to update appointment status",
  )

export interface IVerifiedPayment {
  id: string
  paymentStatus: "PAID" | "UNPAID"
  tokenNumber: number | null
  tokenCode: string | null
  checkoutStatus: "paid" | "unpaid" | "no_payment_required"
  payment: { amount: number; invoiceUrl: string | null; transactionId: string } | null
  doctor: { name: string }
  sessionStart: string
  sessionEnd: string
  expectedTime: string
}

/** Asks the backend to confirm a Stripe Checkout session (fallback for a delayed/missing webhook). */
export const verifyCheckoutSessionAction = async (sessionId: string) =>
  runAction(
    () => httpClient.get<IVerifiedPayment>(`/payments/verify-session/${encodeURIComponent(sessionId)}`),
    "Couldn't confirm the payment",
  )
