"use server";

import { runAction } from "@/lib/actionUtils";
import { httpClient } from "@/lib/axios/httpClient";
import {
  type ICreatePrescriptionPayload,
  type ICreateReviewPayload,
  type IPrescription,
  type IReview,
  type IUpdatePrescriptionPayload,
  type IUpdateReviewPayload,
} from "@/types/medical.types";

// ---------- Prescriptions ----------

/** Admin: all prescriptions */
export const getAllPrescriptions = async () => httpClient.get<IPrescription[]>("/prescriptions");

/** Doctor or patient: own prescriptions */
export const getMyPrescriptions = async () =>
  httpClient.get<IPrescription[]>("/prescriptions/my-prescriptions");

export const createPrescriptionAction = async (payload: ICreatePrescriptionPayload) =>
  runAction(
    () => httpClient.post<IPrescription>("/prescriptions", payload),
    "Failed to create prescription",
  );

export const updatePrescriptionAction = async (id: string, payload: IUpdatePrescriptionPayload) =>
  runAction(
    () => httpClient.patch<IPrescription>(`/prescriptions/${id}`, payload),
    "Failed to update prescription",
  );

export const deletePrescriptionAction = async (id: string) =>
  runAction(() => httpClient.delete<null>(`/prescriptions/${id}`), "Failed to delete prescription");

// ---------- Reviews ----------

/** Public: all reviews */
export const getAllReviews = async () => httpClient.get<IReview[]>("/reviews");

/** Doctor or patient: own reviews */
export const getMyReviews = async () => httpClient.get<IReview[]>("/reviews/my-reviews");

export const createReviewAction = async (payload: ICreateReviewPayload) =>
  runAction(() => httpClient.post<IReview>("/reviews", payload), "Failed to submit review");

export const updateReviewAction = async (id: string, payload: IUpdateReviewPayload) =>
  runAction(() => httpClient.patch<IReview>(`/reviews/${id}`, payload), "Failed to update review");

export const deleteReviewAction = async (id: string) =>
  runAction(() => httpClient.delete<IReview>(`/reviews/${id}`), "Failed to delete review");
