"use server"

import { runAction } from "@/lib/actionUtils"
import { httpClient } from "@/lib/axios/httpClient"
import {
  type IAdminPatient,
  type IAdminPatientDetails,
  type IAdminUpdatePatientPayload,
} from "@/types/patient.types"

/** Admin: paginated patient list (supports searchTerm, page, limit, sortBy, sortOrder, user.status, ...). */
export const getPatients = async (queryString: string) =>
  httpClient.get<IAdminPatient[]>(queryString ? `/patients?${queryString}` : "/patients")

/** Admin: one patient's account, health data, reports and recent visits. */
export const getPatientByIdAction = async (id: string) =>
  runAction(() => httpClient.get<IAdminPatientDetails>(`/patients/${encodeURIComponent(id)}`), "Failed to load patient")

export const updatePatientAction = async (id: string, payload: IAdminUpdatePatientPayload) =>
  runAction(
    () => httpClient.patch<IAdminPatientDetails>(`/patients/${encodeURIComponent(id)}`, payload),
    "Failed to update patient",
  )

export const deletePatientAction = async (id: string) =>
  runAction(
    () => httpClient.delete<{ message: string; cancelledAppointments: number }>(`/patients/${encodeURIComponent(id)}`),
    "Failed to delete patient",
  )
