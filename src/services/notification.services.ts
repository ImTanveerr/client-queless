"use server"

import { httpClient } from "@/lib/axios/httpClient"
import { type INotificationPage } from "@/types/notification.types"

/** Newest first. Pass the previous page's nextCursor to load older ones. */
export async function getMyNotifications(params: { cursor?: string | null; limit?: number; unreadOnly?: boolean } = {}) {
  return await httpClient.get<INotificationPage>("/notifications", {
    params: {
      limit: params.limit ?? 15,
      ...(params.cursor ? { cursor: params.cursor } : {}),
      ...(params.unreadOnly ? { unread: "true" } : {}),
    },
  })
}

export async function getUnreadNotificationCount() {
  return await httpClient.get<{ unreadCount: number }>("/notifications/unread-count")
}

export async function markNotificationRead(id: string) {
  return await httpClient.patch<{ unreadCount: number }>(`/notifications/${encodeURIComponent(id)}/read`, {})
}

export async function markAllNotificationsRead() {
  return await httpClient.patch<{ unreadCount: number }>("/notifications/read-all", {})
}

export async function deleteNotification(id: string) {
  return await httpClient.delete<{ unreadCount: number }>(`/notifications/${encodeURIComponent(id)}`)
}
