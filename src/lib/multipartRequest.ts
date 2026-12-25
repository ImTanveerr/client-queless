// Server-side only: imported from "use server" service files.
import { getActionErrorMessage } from "@/lib/actionUtils";
import { type ApiErrorResponse, type ApiResponse } from "@/types/api.types";
import { cookies } from "next/headers";
import { fetchWithConnectionRetry } from "@/lib/axios/retryOnConnectionRefused";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

/**
 * Sends multipart/form-data to the backend with the user's cookies forwarded.
 * Uses fetch (not the shared axios client) so the multipart boundary is set correctly.
 */
export const sendMultipart = async <TData>(
  method: "POST" | "PATCH",
  endpoint: string,
  formData: FormData,
  fallbackMessage: string,
): Promise<ApiResponse<TData> | ApiErrorResponse> => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");

  try {
    const res = await fetchWithConnectionRetry(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: { Cookie: cookieHeader },
      body: formData,
    });

    const body = await res.json().catch(() => null);

    if (!res.ok || !body?.success) {
      return { success: false, message: body?.message || fallbackMessage };
    }

    return body as ApiResponse<TData>;
  } catch (error) {
    return { success: false, message: getActionErrorMessage(error, fallbackMessage) };
  }
};
