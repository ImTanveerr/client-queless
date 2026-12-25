export type NotificationType =
  | "BOOKING"
  | "PAYMENT"
  | "REFUND"
  | "CANCELLATION"
  | "VISIT"
  | "REMINDER"
  | "PRESCRIPTION"
  | "REVIEW"
  | "DIAGNOSTIC"
  | "SYSTEM"

export type NotificationLevel = "INFO" | "SUCCESS" | "WARNING" | "ERROR"

export interface INotification {
  id: string
  type: NotificationType
  level: NotificationLevel
  title: string
  message: string
  link?: string | null
  isRead: boolean
  createdAt: string
}

/** GET /notifications */
export interface INotificationPage {
  items: INotification[]
  unreadCount: number
  nextCursor: string | null
}
