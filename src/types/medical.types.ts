// Prescriptions and reviews, as returned by the backend's /prescriptions and /reviews endpoints.

interface IPersonSummary {
  id: string;
  name: string;
  email: string;
  profilePhoto?: string | null;
  contactNumber?: string | null;
}

interface IAppointmentSummary {
  id: string;
  status?: string;
  paymentStatus?: string;
  createdAt?: string | Date;
  /** When the patient was expected (session start + serial offset). */
  expectedTime?: string | Date;
  tokenNumber?: number | null;
}

export type MealTiming = "BEFORE_MEAL" | "AFTER_MEAL";

export interface IPrescriptionMedicine {
  id?: string;
  /** e.g. "Tab. Napa 500 mg" */
  name: string;
  /** e.g. "1 tablet", "2 tsp" */
  dosage?: string | null;
  morning: boolean;
  noon: boolean;
  night: boolean;
  mealTiming: MealTiming;
  /** e.g. "7 days", "1 month", "Continue" */
  duration?: string | null;
  notes?: string | null;
}

export interface IPrescriptionTest {
  id?: string;
  name: string;
  notes?: string | null;
  /** The catalog test it was picked from (null on older free-text tests). */
  diagnosticTestId?: string | null;
  /** Price when prescribed. */
  price?: number | null;
  /** Lab progress; a report opens at /api/test-reports/[id]. */
  status?: "ORDERED" | "SAMPLE_COLLECTED" | "REPORT_READY";
  reportUrl?: string | null;
  reportReadyAt?: string | null;
}

/** What the doctor sends: a catalog test and an optional note. */
export interface IPrescribedTestInput {
  diagnosticTestId: string;
  notes?: string | null;
}

export interface IPrescription {
  id: string;
  followUpDate: string | Date;
  /** General advice; medicines and tests are listed separately. */
  instructions?: string | null;
  medicines?: IPrescriptionMedicine[];
  tests?: IPrescriptionTest[];
  pdfUrl?: string | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  patient?: IPersonSummary | null;
  doctor?: (IPersonSummary & { designation?: string }) | null;
  appointment?: IAppointmentSummary | null;
}

export interface ICreatePrescriptionPayload {
  appointmentId: string;
  instructions?: string | null;
  followUpDate?: string;
  medicines: IPrescriptionMedicine[];
  tests: IPrescribedTestInput[];
}

export interface IUpdatePrescriptionPayload {
  instructions?: string | null;
  followUpDate?: string;
  medicines?: IPrescriptionMedicine[];
  tests?: IPrescribedTestInput[];
}

export interface IReview {
  id: string;
  rating: number;
  comment?: string | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  patient?: IPersonSummary | null;
  doctor?: (IPersonSummary & { designation?: string }) | null;
  appointment?: IAppointmentSummary | null;
}

export interface ICreateReviewPayload {
  appointmentId: string;
  rating: number;
  comment: string;
}

export interface IUpdateReviewPayload {
  rating?: number;
  comment?: string;
}
