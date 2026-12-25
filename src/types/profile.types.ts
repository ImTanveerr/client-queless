import { type IAvailabilitySlot } from "@/types/availability.types";
import { type UserRole } from "@/lib/authUtils";

export type BloodGroup =
  | "A_POSITIVE"
  | "A_NEGATIVE"
  | "B_POSITIVE"
  | "B_NEGATIVE"
  | "AB_POSITIVE"
  | "AB_NEGATIVE"
  | "O_POSITIVE"
  | "O_NEGATIVE";

export const BLOOD_GROUPS: BloodGroup[] = [
  "A_POSITIVE",
  "A_NEGATIVE",
  "B_POSITIVE",
  "B_NEGATIVE",
  "AB_POSITIVE",
  "AB_NEGATIVE",
  "O_POSITIVE",
  "O_NEGATIVE",
];

export const formatBloodGroup = (value?: string | null) =>
  value ? value.replace("_POSITIVE", "+").replace("_NEGATIVE", "-") : "N/A";

export interface IPatientHealthData {
  id?: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  dateOfBirth: string | Date;
  bloodGroup: BloodGroup;
  hasAllergies: boolean;
  hasDiabetes: boolean;
  height: string;
  weight: string;
  smokingStatus: boolean;
  dietaryPreferences?: string | null;
  pregnancyStatus: boolean;
  mentalHealthHistory?: string | null;
  immunizationStatus?: string | null;
  hasPastSurgeries: boolean;
  recentAnxiety: boolean;
  recentDepression: boolean;
  maritalStatus?: string | null;
}

export interface IMedicalReport {
  id: string;
  reportName: string;
  reportLink: string;
  createdAt?: string | Date;
}

interface IProfileBase {
  id: string;
  name: string;
  email: string;
  profilePhoto?: string | null;
  contactNumber?: string | null;
  address?: string | null;
  createdAt?: string | Date;
}

/** An appointment as embedded in GET /auth/me (patient or doctor side). */
export interface IProfileAppointment {
  id: string;
  status: string;
  paymentStatus: string;
  tokenNumber?: number | null;
  tokenCode?: string | null;
  expectedTime: string;
  sessionStart: string;
  sessionEnd: string;
  doctor?: { id: string; name: string; designation?: string } | null;
  patient?: { id: string; name: string } | null;
}

export interface IPatientProfile extends IProfileBase {
  appointments?: IProfileAppointment[];
  reviews?: unknown[];
  prescriptions?: unknown[];
  medicalReports?: IMedicalReport[];
  patientHealthData?: IPatientHealthData | null;
}

export interface IDoctorProfile extends IProfileBase {
  registrationNumber?: string;
  experience?: number;
  gender?: string;
  appointmentFee?: number;
  qualification?: string;
  currentWorkingPlace?: string;
  designation?: string;
  averageRating?: number;
  specialties?: Array<{ specialtyId: string; specialty?: { id: string; title: string; icon?: string | null } }>;
  availabilities?: IAvailabilitySlot[];
  appointments?: IProfileAppointment[];
  reviews?: unknown[];
  prescriptions?: unknown[];
}

/** Shape of GET /auth/me */
export interface IMe {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: string;
  emailVerified: boolean;
  needPasswordChange?: boolean;
  image?: string | null;
  createdAt?: string | Date;
  patient?: IPatientProfile | null;
  doctor?: IDoctorProfile | null;
  admin?: IProfileBase | null;
}

export interface IChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface IUpdatePatientProfilePayload {
  patientInfo?: {
    name?: string;
    contactNumber?: string;
    address?: string;
  };
  patientHealthData?: Partial<Omit<IPatientHealthData, "id">>;
  medicalReports?: Array<{ shouldDelete: true; reportId: string }>;
}
