"use server";

import { runAction } from "@/lib/actionUtils";
import { httpClient } from "@/lib/axios/httpClient";
import {
  type IAdmin,
  type IAdminUser,
  type IChangeUserStatusPayload,
  type ICreateAdminPayload,
  type IUpdateAdminPayload,
} from "@/types/admin.types";

export const getAdmins = async () => httpClient.get<IAdmin[]>("/admins");

export const createAdminAction = async (payload: ICreateAdminPayload) =>
  runAction(() => httpClient.post<IAdmin>("/users/create-admin", payload), "Failed to create admin");

export const updateAdminAction = async (id: string, payload: IUpdateAdminPayload) =>
  runAction(() => httpClient.patch<IAdmin>(`/admins/${id}`, payload), "Failed to update admin");

export const deleteAdminAction = async (id: string) =>
  runAction(() => httpClient.delete<IAdmin>(`/admins/${id}`), "Failed to delete admin");

export const changeUserStatusAction = async (payload: IChangeUserStatusPayload) =>
  runAction(
    () => httpClient.patch<IAdminUser>("/admins/change-user-status", payload),
    "Failed to change user status",
  );
