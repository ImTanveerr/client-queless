"use server";

import { runAction } from "@/lib/actionUtils";
import { httpClient } from "@/lib/axios/httpClient";
import { sendMultipart } from "@/lib/multipartRequest";
import { setTokenInCookies } from "@/lib/tokenUtils";
import { type IChangePasswordPayload, type IMe } from "@/types/profile.types";

/** Full profile of the logged-in user (patient/doctor/admin relation included). */
export const getMe = async () => httpClient.get<IMe>("/auth/me");

interface IChangePasswordResult {
  accessToken?: string;
  refreshToken?: string;
  token?: string;
}

export const changePasswordAction = async (payload: IChangePasswordPayload) => {
  if (!payload.currentPassword || !payload.newPassword) {
    return { success: false as const, message: "Both current and new password are required" };
  }

  const result = await runAction(
    () => httpClient.post<IChangePasswordResult>("/auth/change-password", payload),
    "Failed to change password",
  );

  // The backend rotates the session (other sessions are revoked). Its Set-Cookie headers don't
  // reach the browser through this server-side call, so store the new tokens ourselves.
  if (result.success && result.data) {
    const { accessToken, refreshToken, token } = result.data;
    if (accessToken) await setTokenInCookies("accessToken", accessToken);
    if (refreshToken) await setTokenInCookies("refreshToken", refreshToken);
    if (token) await setTokenInCookies("better-auth.session_token", token, 24 * 60 * 60);
  }

  return { success: result.success, message: result.message } as
    | { success: true; message: string }
    | { success: false; message: string };
};

/**
 * Patient profile update. formData fields:
 *  - data: JSON string of IUpdatePatientProfilePayload
 *  - profilePhoto: optional image file
 *  - medicalReports: optional files (up to 5)
 */
export const updateMyPatientProfileAction = async (formData: FormData) =>
  sendMultipart<unknown>("PATCH", "/patients/update-my-profile", formData, "Failed to update profile");

// ---------- Forgot / reset password (logged-out OTP flow) ----------

/** Emails a 6-digit reset code. The backend requires the account's email to be verified. */
export const forgetPasswordAction = async (email: string) =>
  runAction(() => httpClient.post<null>("/auth/forget-password", { email }), "Failed to send reset code")

export const resetPasswordAction = async (payload: { email: string; otp: string; newPassword: string }) =>
  runAction(() => httpClient.post<null>("/auth/reset-password", payload), "Failed to reset password")

/** Confirms the 6-digit code emailed on sign-up / sign-in. */
export const verifyEmailAction = async (payload: { email: string; otp: string }) =>
  runAction(() => httpClient.post<null>("/auth/verify-email", payload), "Failed to verify email")

/**
 * Patient sign-up. The backend creates the account and emails a verification code; the user must
 * verify before logging in, so no session cookies are stored here.
 */
export const registerPatientAction = async (payload: { name: string; email: string; password: string }) =>
  runAction(() => httpClient.post<unknown>("/auth/register", payload), "Failed to create account")

/**
 * Any role: update own name / contact number / address and profile photo.
 * formData fields: `data` = JSON { name?, contactNumber?, address?, removePhoto? },
 * `profilePhoto` = optional image file (JPG/PNG/WebP, max 2 MB) — uploaded to Cloudinary by the backend.
 */
export const updateMyProfileAction = async (formData: FormData) =>
  sendMultipart<unknown>("PATCH", "/users/me", formData, "Failed to update your profile")
