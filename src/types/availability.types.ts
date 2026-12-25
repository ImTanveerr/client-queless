export type Weekday =
  | "SATURDAY"
  | "SUNDAY"
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"

/** Clinic-wide settings, editable by admins only. Times are "HH:mm" in clinic time (Asia/Dhaka). */
export interface IClinicSettings {
  officeStartTime: string
  officeEndTime: string
  /** Minutes per patient: serial N is expected at session start + (N - 1) × this. */
  slotDurationMinutes: number
  /** How many days ahead patients can book. */
  bookingWindowDays: number
  updatedAt?: string
}

export interface IUpdateClinicSettingsPayload {
  officeStartTime?: string
  officeEndTime?: string
  slotDurationMinutes?: number
  bookingWindowDays?: number
}

/** One recurring weekly session of a doctor, e.g. every Saturday 18:00–20:00. */
export interface IAvailabilitySlot {
  id?: string
  dayOfWeek: Weekday
  startTime: string
  endTime: string
}

export interface IMyAvailability {
  settings: IClinicSettings
  slots: IAvailabilitySlot[]
}

export interface IReplaceAvailabilityPayload {
  slots: Array<Pick<IAvailabilitySlot, "dayOfWeek" | "startTime" | "endTime">>
}

/** A concrete upcoming session a patient can book. */
export interface IDoctorSession {
  /** Clinic-local date "YYYY-MM-DD". */
  date: string
  dayOfWeek: Weekday
  startTime: string
  endTime: string
  sessionStart: string
  sessionEnd: string
  slotDurationMinutes: number
  capacity: number
  booked: number
  available: number
  /** Serial the next patient would get (null when full). */
  nextSerial: number | null
  nextExpectedTime: string | null
}

export interface IDoctorSessions {
  settings: IClinicSettings
  sessions: IDoctorSession[]
}

export interface IDoctorWeeklyAvailability {
  id: string
  name: string
  email: string
  profilePhoto?: string | null
  designation?: string | null
  availabilities: IAvailabilitySlot[]
}

export interface IAllDoctorsAvailability {
  settings: IClinicSettings
  doctors: IDoctorWeeklyAvailability[]
}

export interface IUpdateClinicSettingsResult {
  settings: IClinicSettings
  doctorsOutsideOfficeHours: number
}
