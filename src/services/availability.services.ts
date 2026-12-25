"use server"

import { httpClient } from "@/lib/axios/httpClient"
import {
  type IAllDoctorsAvailability,
  type IClinicSettings,
  type IDoctorSessions,
  type IMyAvailability,
  type IReplaceAvailabilityPayload,
  type IUpdateClinicSettingsPayload,
  type IUpdateClinicSettingsResult,
} from "@/types/availability.types"

/** Office hours + minutes per patient (public). */
export const getClinicSettings = async () => httpClient.get<IClinicSettings>("/availability/settings")

/** Admin only. */
export const updateClinicSettings = async (payload: IUpdateClinicSettingsPayload) =>
  httpClient.patch<IUpdateClinicSettingsResult>("/availability/settings", payload)

/** Doctor: own weekly pattern plus the clinic settings it must fit in. */
export const getMyAvailability = async () => httpClient.get<IMyAvailability>("/availability/my")

/** Doctor: replaces the whole weekly pattern. */
export const replaceMyAvailability = async (payload: IReplaceAvailabilityPayload) =>
  httpClient.put<IMyAvailability>("/availability/my", payload)

/** Admin: every doctor's weekly pattern. */
export const getAllDoctorsAvailability = async () => httpClient.get<IAllDoctorsAvailability>("/availability/doctors")

/** Public: a doctor's upcoming bookable sessions with serials left. */
export const getDoctorSessions = async (doctorId: string) =>
  httpClient.get<IDoctorSessions>(`/availability/doctors/${encodeURIComponent(doctorId)}/sessions`)
