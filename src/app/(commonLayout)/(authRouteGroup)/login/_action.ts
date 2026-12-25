"use server";

import { getDefaultDashboardRoute, isValidRedirectForRole, UserRole } from "@/lib/authUtils";
import { httpClient } from "@/lib/axios/httpClient";
import { setTokenInCookies } from "@/lib/tokenUtils";
import { ApiErrorResponse } from "@/types/api.types";
import { ILoginResponse } from "@/types/auth.types";
import { ILoginPayload, loginZodSchema } from "@/zod/auth.validation";
import { isAxiosError } from "axios";

/** Turns backend / network failures into a message a user can act on. */
const getLoginErrorMessage = (error: unknown): string => {
    if (isAxiosError(error)) {
        if (!error.response) {
            return "Can't reach the server right now. Please try again in a moment.";
        }

        const message = (error.response.data as { message?: unknown })?.message;
        if (typeof message === "string" && message.trim()) {
            if (/invalid (email|password)/i.test(message)) {
                return "Incorrect email or password.";
            }
            if (/blocked/i.test(message)) {
                return "This account has been blocked. Please contact support.";
            }
            if (/deleted/i.test(message)) {
                return "This account no longer exists.";
            }
            return message;
        }

        if (error.response.status === 401) {
            return "Incorrect email or password.";
        }
    }

    return "Something went wrong while logging in. Please try again.";
};

export type LoginActionResult = { success: true; redirectTo: string } | ApiErrorResponse;

/**
 * Logs in and stores the session cookies. Returns where to go next instead of calling redirect():
 * a redirect thrown from a server action that the client awaits inside try/catch gets caught as an
 * error ("NEXT_REDIRECT") and the user is never navigated. The form navigates with the result.
 */
export const loginAction = async (payload : ILoginPayload, redirectPath ?: string ) : Promise<LoginActionResult> =>{
    const parsedPayload = loginZodSchema.safeParse({ ...payload, email: payload.email?.trim() });

    if(!parsedPayload.success){
        return {
            success: false,
            message: parsedPayload.error.issues[0]?.message || "Invalid input",
        }
    }

    let targetPath: string;

    try {
        const response = await httpClient.post<ILoginResponse>("/auth/login", parsedPayload.data);

        const { accessToken, refreshToken, token, user } = response.data;
        await setTokenInCookies("accessToken", accessToken);
        await setTokenInCookies("refreshToken", refreshToken);
        await setTokenInCookies("better-auth.session_token", token, 24 * 60 * 60); // 1 day in seconds

        const role = user.role as UserRole;

        if (user.needPasswordChange) {
            // Accounts created by an admin must replace their temporary password first.
            targetPath = `/reset-password?email=${encodeURIComponent(user.email)}`;
        } else {
            targetPath = redirectPath && isValidRedirectForRole(redirectPath, role)
                ? redirectPath
                : getDefaultDashboardRoute(role);
        }
    } catch (error: unknown) {
        // Never log the raw error: axios errors include the request body, i.e. the password.
        const status = isAxiosError(error) ? error.response?.status : undefined;
        const backendMessage = isAxiosError(error) ? (error.response?.data as { message?: string })?.message : undefined;
        console.warn(`Login failed (status ${status ?? "network error"}): ${backendMessage ?? "no message"}`);

        if (backendMessage && /email not verified/i.test(backendMessage)) {
            // The backend emails a fresh verification code on this sign-in attempt.
            return {
                success: true,
                redirectTo: `/verify-email?email=${encodeURIComponent(parsedPayload.data.email)}`,
            }
        }

        return {
            success: false,
            message: getLoginErrorMessage(error),
        }
    }

    return { success: true, redirectTo: targetPath };
}
