import { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";

/**
 * ~11s of retries in total (0.4 + 0.8 + … + 2.8). A tsx-watch restart that reconnects Prisma to the
 * hosted database can take longer than 6s, which used to surface as "Couldn't load data".
 */
export const MAX_CONNECTION_RETRIES = 7;
export const CONNECTION_RETRY_DELAY_MS = 400;

type RetryableConfig = InternalAxiosRequestConfig & { __connRetries?: number };

const isConnectionRefused = (error: AxiosError) =>
  error.code === "ECONNREFUSED" || (error.cause as { code?: string } | undefined)?.code === "ECONNREFUSED";

/**
 * The backend restarts briefly whenever its code changes (tsx watch) or it's redeployed.
 * A refused connection means the request never reached the server, so retrying is safe even for
 * POST/PATCH (nothing can be applied twice). Timeouts and HTTP errors are NOT retried.
 */
export const retryOnConnectionRefused = (instance: AxiosInstance, delayMs = CONNECTION_RETRY_DELAY_MS) => {
  instance.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as RetryableConfig | undefined;
    if (!config || !isConnectionRefused(error) || (config.__connRetries ?? 0) >= MAX_CONNECTION_RETRIES) {
      throw error;
    }
    const attempt = (config.__connRetries ?? 0) + 1;
    config.__connRetries = attempt;
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    return instance.request(config);
  });
  return instance;
};

/** fetch() equivalent: retries only when the connection was refused (backend restarting). */
export const fetchWithConnectionRetry = async (
  input: string,
  init?: RequestInit,
  delayMs = CONNECTION_RETRY_DELAY_MS,
): Promise<Response> => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(input, init);
    } catch (error) {
      // Node puts the code on error.cause ("fetch failed"); Bun puts it on the error itself.
      const err = error as { code?: string; cause?: { code?: string } };
      const code = err.code ?? err.cause?.code;
      if (code !== "ECONNREFUSED" || attempt >= MAX_CONNECTION_RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }
};
