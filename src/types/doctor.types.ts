import { type IAvailabilitySlot, type IClinicSettings, type IDoctorSession } from "./availability.types";

export enum Gender {
    MALE = "MALE",
    FEMALE = "FEMALE",
    OTHER = "OTHER"
}

export enum UserStatus {
    ACTIVE = "ACTIVE",
  BLOCKED = "BLOCKED",
  DELETED = "DELETED",
}


export interface IDoctor {
    /** Weekly chamber sessions; present when requested with include=availabilities. */
    availabilities?: IAvailabilitySlot[];
    id: number;
    name: string;
    email: string;
    profilePhoto?: string;
    contactNumber?: string;
    address?: string;
    registrationNumber: string;
    experience?: number;
    gender: Gender;
    appointmentFee: number;
    qualification: string;
    currentWorkingPlace: string;
    designation: string;
    averageRating: number;
    createdAt: Date;
    user : {
        status : UserStatus
    };
    specialties : Array<{
        specialtyId : string;
        doctorId : string;
        specialty : {
            id : string;
            title : string;
            icon : string;
        }
    }>
}

export interface ICreateDoctorPayload {
    password: string;
    doctor: {
        name: string;
        email: string;
        contactNumber: string;
        address?: string;
        registrationNumber: string;
        experience?: number;
        gender: Gender.MALE | Gender.FEMALE;
        appointmentFee: number;
        qualification: string;
        currentWorkingPlace: string;
        designation: string;
    };
    specialties: string[];
}

export interface IUpdateDoctorSpecialtyChange {
    specialtyId: string;
    shouldDelete?: boolean;
}

export interface IUpdateDoctorPayload {
    doctor?: {
        name?: string;
        contactNumber?: string;
        address?: string;
        registrationNumber?: string;
        experience?: number;
        gender?: Gender.MALE | Gender.FEMALE;
        appointmentFee?: number;
        qualification?: string;
        currentWorkingPlace?: string;
        designation?: string;
    };
    specialties?: IUpdateDoctorSpecialtyChange[];
}

export interface IDoctorUserDetails {
    id?: string;
    email?: string;
    name?: string;
    role?: string;
    status?: string;
    emailVerified?: boolean;
    image?: string;
    isDeleted?: boolean;
    deletedAt?: string | Date | null;
    createdAt?: string | Date;
    updatedAt?: string | Date;
}

export interface IDoctorReview {
    id?: string;
    rating?: number;
    comment?: string;
    patientId?: string;
    createdAt?: string | Date;
}


export interface IDoctorAppointmentItem {
    id?: string;
    status?: string;
    createdAt?: string | Date;
    patient?: {
        id?: string;
        name?: string;
        email?: string;
    };
    tokenNumber?: number | null;
    sessionStart?: string | Date;
    sessionEnd?: string | Date;
    expectedTime?: string | Date;
    prescription?: {
        id?: string;
    } | null;
}

export interface IDoctorDetails extends Omit<IDoctor, "user"> {
    user: IDoctorUserDetails;
    appointments?: IDoctorAppointmentItem[];
    availabilities?: IAvailabilitySlot[];
    reviews?: IDoctorReview[];
}

/** GET /doctors/:id/public — patient-facing profile (no contact details, no appointments). */
export interface IPublicDoctorProfile {
    id: string;
    name: string;
    profilePhoto?: string | null;
    registrationNumber: string;
    experience: number;
    gender: Gender;
    appointmentFee: number;
    qualification: string;
    currentWorkingPlace: string;
    designation: string;
    averageRating: number;
    specialties: Array<{
        specialtyId: string;
        specialty: { id: string; title: string; icon?: string | null };
    }>;
    /** Recurring weekly sessions, e.g. every Saturday 18:00-20:00. */
    availabilities: IAvailabilitySlot[];
    settings: IClinicSettings;
    /** Concrete sessions within the booking window, earliest first, with serials left. */
    upcomingSessions: IDoctorSession[];
    reviews: Array<{ id: string; rating: number; comment?: string | null; createdAt: string }>;
}
