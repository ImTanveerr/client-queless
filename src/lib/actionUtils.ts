import { type ApiErrorResponse, type ApiResponse } from "@/types/api.types";

/** Extracts the backend's error message from an axios error, falling back to a generic one. */
export const getActionErrorMessage = (error: unknown, fallbackMessage: string): string => {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    error.response &&
    typeof error.response === "object" &&
    "data" in error.response &&
    error.response.data &&
    typeof error.response.data === "object" &&
    "message" in error.response.data &&
    typeof error.response.data.message === "string"
  ) {
    return error.response.data.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallbackMessage;
};

/**
 * Runs a service call and converts thrown errors into an `ApiErrorResponse`, so server actions
 * always return a serialisable result (thrown errors are masked by Next.js in production).
 */
export const runAction = async <TData>(
  call: () => Promise<ApiResponse<TData>>,
  fallbackMessage: string,
): Promise<ApiResponse<TData> | ApiErrorResponse> => {
  try {
    return await call();
  } catch (error: unknown) {
    return {
      success: false,
      message: getActionErrorMessage(error, fallbackMessage),
    };
  }
};
