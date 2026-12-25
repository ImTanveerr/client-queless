"use server";

import { runAction } from "@/lib/actionUtils";
import { httpClient } from "@/lib/axios/httpClient";
import { sendMultipart } from "@/lib/multipartRequest";
import { type ISpecialty } from "@/types/specialty.types";

export const getSpecialties = async () => httpClient.get<ISpecialty[]>("/specialties");

/** formData fields: title (required), description (optional), file (optional icon image) */
export const createSpecialtyAction = async (formData: FormData) => {
  const title = formData.get("title");
  if (typeof title !== "string" || !title.trim()) {
    return { success: false as const, message: "Title is required" };
  }

  return sendMultipart<ISpecialty>("POST", "/specialties", formData, "Failed to create specialty");
};

export const deleteSpecialtyAction = async (id: string) =>
  runAction(() => httpClient.delete<ISpecialty>(`/specialties/${id}`), "Failed to delete specialty");
