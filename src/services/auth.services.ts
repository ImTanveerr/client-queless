/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { setTokenInCookies } from "@/lib/tokenUtils";
import { fetchWithConnectionRetry } from "@/lib/axios/retryOnConnectionRefused";
import { cookies } from "next/headers";

const BASE_API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if(!BASE_API_URL){
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not defined");
}

export async function getNewTokensWithRefreshToken(refreshToken  : string) : Promise<boolean> {
    try {
        const res = await fetchWithConnectionRetry(`${BASE_API_URL}/auth/refresh-token`, {
            method: "POST",
            headers:{
                "Content-Type": "application/json",
                Cookie : `refreshToken=${refreshToken}`
            }
        });

        if(!res.ok){
            return false;
        }

        const {data} = await res.json();

        const { accessToken, refreshToken: newRefreshToken, token } = data;

        if(accessToken){
            await setTokenInCookies("accessToken", accessToken);
        }

        if(newRefreshToken){
            await setTokenInCookies("refreshToken", newRefreshToken);
        }

        if(token){
            await setTokenInCookies("better-auth.session_token", token, 24 * 60 * 60); // 1 day in seconds
        }

        return true;
    } catch (error) {
        console.error("Error refreshing token:", error);
        return false;
    }
}

/**
 * Signed-in user plus *why* there isn't one: "unauthorized" means the backend rejected the session
 * (logged out elsewhere / expired), "unavailable" means the backend couldn't be reached. The proxy
 * logs the user out only for "unauthorized".
 */
export async function getSessionUser(): Promise<{ user: any | null; state: "ok" | "anonymous" | "unauthorized" | "unavailable" }> {
    // Read cookies outside the try/catch so Next.js can detect dynamic
    // rendering (its internal signal is thrown and must not be swallowed).
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;
    const sessionToken = cookieStore.get("better-auth.session_token")?.value

    if (!accessToken) {
        return { user: null, state: "anonymous" };
    }

    try {
        // view=session: account fields only (fast). Full profile data comes from profile.services getMe.
        const res = await fetchWithConnectionRetry(`${BASE_API_URL}/auth/me?view=session`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Cookie: `accessToken=${accessToken}; better-auth.session_token=${sessionToken ?? ""}`
            }
        });

        if (res.status === 401) {
            return { user: null, state: "unauthorized" };
        }
        if (!res.ok) {
            console.error("Failed to fetch user info:", res.status, res.statusText);
            return { user: null, state: "unavailable" };
        }

        const { data } = await res.json();
        return { user: data, state: "ok" };
    } catch (error) {
        console.error("Error fetching user info:", error);
        return { user: null, state: "unavailable" };
    }
}

export async function getUserInfo() {
    return (await getSessionUser()).user;
}

/**
 * Logs the user out: revokes the session on the backend, then clears the auth cookies here.
 * The backend's Set-Cookie headers don't reach the browser through this server-side call, so the
 * cookies must be deleted on the Next.js side. Cookies are cleared even if the backend call fails,
 * so the user is never stuck logged in.
 */
export async function logoutAction(): Promise<{ success: boolean }> {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;
    const sessionToken = cookieStore.get("better-auth.session_token")?.value;

    if (accessToken) {
        try {
            await fetchWithConnectionRetry(`${BASE_API_URL}/auth/logout`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: `accessToken=${accessToken}; better-auth.session_token=${sessionToken ?? ""}`,
                },
                signal: AbortSignal.timeout(5000),
            });
        } catch (error) {
            console.error("Backend logout failed; clearing local session anyway:", error);
        }
    }

    cookieStore.delete("accessToken");
    cookieStore.delete("refreshToken");
    cookieStore.delete("better-auth.session_token");

    return { success: true };
}
