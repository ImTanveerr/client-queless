"use server";

import { httpClient } from "@/lib/axios/httpClient";

/** GET /stats — the backend returns a role-specific shape (admin / doctor / patient). Throws on failure. */
export async function getMyStats<TData>() {
    return await httpClient.get<TData>("/stats")
}
