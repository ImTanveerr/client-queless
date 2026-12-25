export type AdminPaymentStatus = "PAID" | "UNPAID" | "REFUNDED"
export type PaymentMethod = "CARD" | "CASH"

interface IPaymentPerson {
  id: string
  name: string
  email: string
  profilePhoto?: string | null
}

export interface IAdminPayment {
  id: string
  amount: number
  transactionId: string
  status: AdminPaymentStatus
  method?: PaymentMethod | null
  paidAt?: string | null
  invoiceUrl?: string | null
  refundedAt?: string | null
  refundReason?: string | null
  stripeRefundId?: string | null
  createdAt: string
  updatedAt: string
  appointmentId: string
  appointment: {
    id: string
    status: string
    paymentStatus: string
    expectedTime: string
    sessionStart: string
    tokenCode?: string | null
    patient: IPaymentPerson
    doctor: IPaymentPerson
  }
}

export interface IAdminPaymentDetails extends IAdminPayment {
  appointment: IAdminPayment["appointment"] & {
    sessionEnd: string
    tokenNumber?: number | null
    createdAt: string
    patient: IPaymentPerson & { contactNumber?: string | null }
    doctor: IPaymentPerson & { appointmentFee: number }
  }
  stripe: {
    flow: string | null
    checkoutSessionId: string | null
    paymentIntentId: string | null
    customerEmail: string | null
    currency: string | null
    amountTotal: number | null
    recordedBy: string | null
    note: string | null
  } | null
  /** Paid, but the appointment was cancelled: the patient is owed a refund. */
  needsRefund: boolean
}

interface ISummaryFigure {
  amount: number
  count: number
}

export interface IPaymentSummary {
  collected: ISummaryFigure
  refunded: ISummaryFigure
  due: ISummaryFigure
  needsRefund: ISummaryFigure
  cash: ISummaryFigure
}

export interface IRefundPaymentPayload {
  reason?: string
  cancelAppointment?: boolean
}
