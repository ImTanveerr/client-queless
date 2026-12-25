"use server"

import { runAction } from "@/lib/actionUtils"
import { replaceMyAvailability, updateClinicSettings } from "@/services/availability.services"
import { type IReplaceAvailabilityPayload, type IUpdateClinicSettingsPayload } from "@/types/availability.types"

export const updateClinicSettingsAction = async (payload: IUpdateClinicSettingsPayload) =>
  runAction(() => updateClinicSettings(payload), "Failed to update office hours")

export const replaceMyAvailabilityAction = async (payload: IReplaceAvailabilityPayload) =>
  runAction(() => replaceMyAvailability(payload), "Failed to save your weekly schedule")
