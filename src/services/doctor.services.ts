"use server";

import { httpClient } from "@/lib/axios/httpClient";
import { ICreateDoctorPayload, IDoctor, IDoctorDetails, IPublicDoctorProfile, IUpdateDoctorPayload } from "@/types/doctor.types";
import { ISpecialty } from "@/types/specialty.types";


export const getDoctors = async (queryString : string) => {
    try {
        const doctors = await httpClient.get<IDoctor[]>(queryString ? `/doctors?${queryString}` : "/doctors");
        return doctors;
    } catch (error) {
        throw error;
    }
}

export const getAllSpecialties = async () => {
    try {
        const specialties = await httpClient.get<ISpecialty[]>("/specialties");
        return specialties;
    } catch (error) {
        throw error;
    }
}

export const createDoctor = async (payload: ICreateDoctorPayload) => {
    try {
        const response = await httpClient.post<IDoctor>("/users/create-doctor", payload);
        return response;
    } catch (error) {
        throw error;
    }
}

export const updateDoctor = async (id: string, payload: IUpdateDoctorPayload) => {
    try {
        const response = await httpClient.patch<IDoctor>(`/doctors/${id}`, payload);
        return response;
    } catch (error) {
        throw error;
    }
}

export const deleteDoctor = async (id: string) => {
    try {
        const response = await httpClient.delete<{ message: string }>(`/doctors/${id}`);
        return response;
    } catch (error) {
        throw error;
    }
}

export const getDoctorById = async (id: string) => {
    try {
        const doctor = await httpClient.get<IDoctorDetails>(`/doctors/${id}`);
        return doctor;
    } catch (error) {
        throw error;
    }
}
/** Public doctor profile used by the consultation and booking pages (any visitor or patient). */
export const getPublicDoctorById = async (id: string) => {
    return await httpClient.get<IPublicDoctorProfile>(`/doctors/${encodeURIComponent(id)}/public`);
}
