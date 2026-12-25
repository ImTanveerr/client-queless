import { type IAppointment } from "./appointment.types"

export type PatientAccountStatus = "ACTIVE" | "BLOCKED" | "DELETED"

export type BloodGroup =
  | "A_POSITIVE"
  | "A_NEGATIVE"
  | "B_POSITIVE"
  | "B_NEGATIVE"
  | "AB_POSITIVE"
  | "AB_NEGATIVE"
  | "O_POSITIVE"
  | "O_NEGATIVE"

/** A row of GET /patients (admin only). */
export interface IAdminPatient {
  id: string
  name: string
  email: string
  profilePhoto?: string | null
  contactNumber?: string | null
  address?: string | null
  createdAt: string
  updatedAt?: string
  userId: string
  user: {
    id: string
    status: PatientAccountStatus
    emailVerified: boolean
    createdAt: string
  }
  patientHealthData?: {
    gender: "MALE" | "FEMALE" | "OTHER"
    bloodGroup: BloodGroup
    dateOfBirth: string
  } | null
  _count: { appointments: number; prescriptions: number; medicalReports: number }
}

export interface IPatientHealthData {
  gender: "MALE" | "FEMALE" | "OTHER"
  dateOfBirth: string
  bloodGroup: BloodGroup
  hasAllergies: boolean
  hasDiabetes: boolean
  height: string
  weight: string
  smokingStatus: boolean
  dietaryPreferences?: string | null
  pregnancyStatus: boolean
  mentalHealthHistory?: string | null
  immunizationStatus?: string | null
  hasPastSurgeries: boolean
  recentAnxiety: boolean
  recentDepression: boolean
  maritalStatus?: string | null
}

/** GET /patients/:id (admin only). */
export interface IAdminPatientDetails extends Omit<IAdminPatient, "user" | "patientHealthData" | "_count"> {
  user: IAdminPatient["user"] & { needPasswordChange: boolean }
  patientHealthData?: IPatientHealthData | null
  medicalReports: Array<{ id: string; reportName: string; reportLink: string; createdAt: string }>
  /** The 20 most recent appointments. */
  appointments: Array<
    IAppointment & {
      prescription?: { id: string; pdfUrl?: string | null } | null
    }
  >
  _count: { appointments: number; prescriptions: number; medicalReports: number; reviews: number }
  appointmentSummary: {
    SCHEDULED: number
    INPROGRESS: number
    COMPLETED: number
    CANCELED: number
    totalPaid: number
  }
}

/** Admins may only correct contact details. Empty string clears an optional field. */
export interface IAdminUpdatePatientPayload {
  name?: string
  contactNumber?: string | null
  address?: string | null
}
