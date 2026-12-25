export type AppointmentStatus =
  | "SCHEDULED"
  | "INPROGRESS"
  | "COMPLETED"
  | "CANCELED"
  | string

export type PaymentStatus = "PAID" | "UNPAID" | "REFUNDED" | string

export interface IAppointmentDoctor {
  id?: string
  name?: string
  email?: string
  profilePhoto?: string
  designation?: string
  currentWorkingPlace?: string
  appointmentFee?: number
}

export interface IAppointmentPatient {
  id?: string
  name?: string
  email?: string
  contactNumber?: string | null
  profilePhoto?: string | null
}

export interface IAppointmentPayment {
  id?: string
  amount?: number
  transactionId?: string
  status?: PaymentStatus
  invoiceUrl?: string | null
}

export interface IAppointment {
  id: string
  doctorId?: string
  patientId?: string
  videoCallingId?: string
  status?: AppointmentStatus
  paymentStatus?: PaymentStatus
  createdAt?: string | Date
  updatedAt?: string | Date
  /** Doctor's session this visit belongs to, e.g. Sat 18:00–20:00 (ISO instants). */
  sessionStart?: string
  sessionEnd?: string
  /** When this patient is expected: session start + (serial − 1) × minutes per patient. */
  expectedTime?: string
  /** Serial within the session (1, 2, 3 …); null once cancelled. tokenCode keeps the original. */
  tokenNumber?: number | null
  tokenCode?: string | null
  /** Visit day as a UTC-midnight date, e.g. "2026-12-08T00:00:00.000Z". */
  tokenDate?: string | null
  doctor?: IAppointmentDoctor | null
  patient?: IAppointmentPatient | null
  payment?: IAppointmentPayment | null
}

export interface IBookAppointmentPayload {
  doctorId: string
  /** Session date, clinic-local "YYYY-MM-DD". */
  date: string
  /** Session start "HH:mm", as listed in the doctor's upcoming sessions. */
  startTime: string
}

export interface IBookAppointmentResult {
  appointment: IAppointment
  payment?: IAppointmentPayment
  paymentUrl?: string | null
}

export interface IInitiatePaymentResult {
  paymentUrl: string
}