/* eslint-disable @typescript-eslint/no-explicit-any */
import { getNewTokensWithRefreshToken } from '@/services/auth.services';
import { ApiResponse } from '@/types/api.types';
import axios from 'axios';
import { cookies, headers } from 'next/headers';
import { isTokenExpiringSoon } from '../tokenUtils';
import { retryOnConnectionRefused } from './retryOnConnectionRefused';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if(!API_BASE_URL) {
    throw new Error('API_BASE_URL is not defined in environment variables');
}

async function tryRefreshToken(
    accessToken: string,
    refreshToken: string
): Promise<void>
{
    if(!(await isTokenExpiringSoon(accessToken))) {
        return;
    }

    const requestHeader = await headers();

    if (requestHeader.get("x-token-refreshed") === "1") {
        return; // avoid multiple refresh attempts in the same request lifecycle
    }

    try {
        await getNewTokensWithRefreshToken(refreshToken);
    } catch (error : any) {
        console.error("Error refreshing token in http client:", error);
    }
}

const axiosInstance = async () => {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("accessToken")?.value;
    const refreshToken = cookieStore.get("refreshToken")?.value;

    if(accessToken && refreshToken){
        await tryRefreshToken(accessToken, refreshToken);
    }

    const cookieHeader = cookieStore
                                .getAll()
                                .map((cookie) => `${cookie.name}=${cookie.value}`)
                                .join("; ");    
    // eg Cookie: "accessToken=abc123; refreshToken=def456"

    const instance = axios.create({
        baseURL : API_BASE_URL,
        timeout : 30000,
        headers:{
            'Content-Type' : 'application/json',
            Cookie : cookieHeader
        }
    })

    retryOnConnectionRefused(instance);

    return instance;
}



/**
 * Log only unexpected failures (network errors, timeouts, 5xx). 4xx responses are normal
 * business answers (wrong password, not found, validation) that callers handle and show
 * to the user, so dumping the whole AxiosError for them only floods the server log.
 */
const logRequestFailure = (method: string, endpoint: string, error: unknown) => {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status !== undefined && status < 500) return;
    const reason = axios.isAxiosError(error)
        ? `${status ?? error.code ?? "network error"} ${error.message}`
        : String(error);
    console.error(`${method} ${endpoint} failed: ${reason}`);
}

export interface ApiRequestOptions {
    params?: Record<string, unknown>;
    headers?: Record<string, string>;
}

const httpGet = async <TData>(endpoint: string, options?: ApiRequestOptions) : Promise<ApiResponse<TData>> => {
    // Outside try/catch so Next.js dynamic-rendering signals from cookies() propagate.
    const instance = await axiosInstance();
    try {
        const response = await instance.get<ApiResponse<TData>>(endpoint, {
            params: options?.params,
            headers: options?.headers,
        });
        return response.data;
    } catch (error) {       
        logRequestFailure("GET", endpoint, error);
        throw error;
    }
}

const httpPost = async <TData>(endpoint: string, data: unknown, options?: ApiRequestOptions) : Promise<ApiResponse<TData>> => {
    // Outside try/catch so Next.js dynamic-rendering signals from cookies() propagate.
    const instance = await axiosInstance();
    try {
        const response = await instance.post<ApiResponse<TData>>(endpoint, data, {
            params: options?.params,
            headers: options?.headers,
        });
        return response.data;
    } catch (error) {
        logRequestFailure("POST", endpoint, error);
        throw error;
    }
}

const httpPut = async <TData>(endpoint: string, data: unknown, options?: ApiRequestOptions) : Promise<ApiResponse<TData>> => {
    // Outside try/catch so Next.js dynamic-rendering signals from cookies() propagate.
    const instance = await axiosInstance();
    try {
        const response = await instance.put<ApiResponse<TData>>(endpoint, data, {
            params: options?.params,
            headers: options?.headers,
        });
        return response.data;
    } catch (error) {
        logRequestFailure("PUT", endpoint, error);
        throw error;
    }
}

const httpPatch = async <TData>(endpoint: string, data: unknown, options?: ApiRequestOptions) : Promise<ApiResponse<TData>> => {
    // Outside try/catch so Next.js dynamic-rendering signals from cookies() propagate.
    const instance = await axiosInstance();
    try {
        const response = await instance.patch<ApiResponse<TData>>(endpoint, data, {
            params: options?.params,
            headers: options?.headers,
        });
        return response.data;
    }
    catch (error) {
        logRequestFailure("PATCH", endpoint, error);
        throw error;
    }
}

const httpDelete =  async <TData>(endpoint: string, options?: ApiRequestOptions) : Promise<ApiResponse<TData>> => {
    // Outside try/catch so Next.js dynamic-rendering signals from cookies() propagate.
    const instance = await axiosInstance();
    try {
        const response = await instance.delete<ApiResponse<TData>>(endpoint, {
            params: options?.params,
            headers: options?.headers,
        });
        return response.data;
    } catch (error) {
        logRequestFailure("DELETE", endpoint, error);
        throw error;
    }
}

export const httpClient = {
    get: httpGet,
    post: httpPost,
    put: httpPut,
    patch: httpPatch,
    delete: httpDelete,
}