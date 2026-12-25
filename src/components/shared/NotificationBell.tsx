"use client"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { clinicDateKey } from "@/lib/clinicTime"
import { cn } from "@/lib/utils"
import {
  deleteNotification,
  getMyNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notification.services"
import { type INotification, type INotificationPage, type NotificationLevel, type NotificationType } from "@/types/notification.types"
import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query"
import { formatDistanceToNowStrict } from "date-fns"
import {
  AlarmClock,
  Bell,
  BellOff,
  CalendarCheck2,
  CalendarX2,
  CheckCheck,
  CreditCard,
  FileText,
  FlaskConical,
  Loader2,
  type LucideIcon,
  RotateCcw,
  Star,
  Stethoscope,
  X,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

const UNREAD_KEY = ["notifications", "unread-count"] as const
const listKey = (filter: Filter) => ["notifications", "list", filter] as const
type Filter = "all" | "unread"
type ListData = InfiniteData<INotificationPage, string | null>

const TYPE_ICON: Record<NotificationType, LucideIcon> = {
  BOOKING: CalendarCheck2,
  PAYMENT: CreditCard,
  REFUND: RotateCcw,
  CANCELLATION: CalendarX2,
  VISIT: Stethoscope,
  REMINDER: AlarmClock,
  PRESCRIPTION: FileText,
  REVIEW: Star,
  DIAGNOSTIC: FlaskConical,
  SYSTEM: Bell,
}

const LEVEL_STYLE: Record<NotificationLevel, string> = {
  INFO: "bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
  SUCCESS: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  WARNING: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  ERROR: "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
}

const unwrap = <T,>(response: { success: boolean; message?: string; data?: T | null }) => {
  if (!response.success || response.data == null) throw new Error(response.message || "Request failed")
  return response.data
}

const timeAgo = (iso: string) => {
  const seconds = (Date.now() - new Date(iso).getTime()) / 1000
  return seconds < 45 ? "just now" : `${formatDistanceToNowStrict(new Date(iso))} ago`
}

/** Applies a change to every cached notification list (both filters). */
const useListCache = () => {
  const queryClient = useQueryClient()
  return (update: (items: INotification[]) => INotification[]) => {
    for (const filter of ["all", "unread"] as Filter[]) {
      queryClient.setQueryData<ListData>(listKey(filter), (data) =>
        data ? { ...data, pages: data.pages.map((page) => ({ ...page, items: update(page.items) })) } : data,
      )
    }
  }
}

const NotificationItem = ({
  notification,
  onOpen,
  onDelete,
}: {
  notification: INotification
  onOpen: (n: INotification) => void
  onDelete: (n: INotification) => void
}) => {
  const Icon = TYPE_ICON[notification.type] ?? Bell
  return (
    <li className="group relative">
      <button
        type="button"
        onClick={() => onOpen(notification)}
        className={cn(
          "flex w-full gap-3 px-4 py-3 pr-10 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none",
          !notification.isRead && "bg-teal-50/40 dark:bg-teal-950/40",
        )}
      >
        <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", LEVEL_STYLE[notification.level])}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-sm leading-snug", notification.isRead ? "font-medium text-foreground/80" : "font-semibold")}>
            {notification.title}
          </span>
          <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">{notification.message}</span>
          <span className="mt-1 block text-[11px] text-muted-foreground/80">{timeAgo(notification.createdAt)}</span>
        </span>
        {!notification.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-500" aria-label="Unread" />}
      </button>
      <button
        type="button"
        onClick={() => onDelete(notification)}
        aria-label={`Delete notification: ${notification.title}`}
        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-opacity hover:bg-muted hover:text-foreground focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </li>
  )
}

/** Bell with unread badge and a popover listing the signed-in user's notifications. */
const NotificationBell = ({ className }: { className?: string }) => {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>("all")
  const router = useRouter()
  const queryClient = useQueryClient()
  const updateLists = useListCache()

  const { data: unreadCount = 0 } = useQuery({
    queryKey: UNREAD_KEY,
    queryFn: async () => unwrap(await getUnreadNotificationCount()).unreadCount,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    staleTime: 10_000,
    retry: 1,
  })

  const list = useInfiniteQuery({
    queryKey: listKey(filter),
    queryFn: async ({ pageParam }) => unwrap(await getMyNotifications({ cursor: pageParam, unreadOnly: filter === "unread" })),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    enabled: open,
    staleTime: 0,
  })

  // New notifications since the last poll: pop a toast and refresh data shown elsewhere on the page.
  const previousUnread = useRef<number | null>(null)
  useEffect(() => {
    const previous = previousUnread.current
    previousUnread.current = unreadCount
    if (previous === null || unreadCount <= previous) return

    void queryClient.invalidateQueries({ queryKey: ["notifications", "list"] })
    void queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] })
    void queryClient.invalidateQueries({ queryKey: ["appointments"] })
    if (open) return

    void (async () => {
      try {
        const page = unwrap(await getMyNotifications({ limit: Math.min(unreadCount - previous, 3), unreadOnly: true }))
        for (const n of page.items) {
          toast(n.title, {
            description: n.message,
            action: n.link ? { label: "View", onClick: () => router.push(n.link!) } : undefined,
          })
        }
      } catch {
        // the badge already shows the new count; a missed toast is harmless
      }
    })()
  }, [unreadCount, open, queryClient, router])

  const setUnread = (value: number) => queryClient.setQueryData(UNREAD_KEY, Math.max(0, value))

  const handleOpenItem = (n: INotification) => {
    if (!n.isRead) {
      updateLists((items) => items.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)))
      setUnread(unreadCount - 1)
      void markNotificationRead(n.id)
        .then((r) => r.success && r.data && setUnread(r.data.unreadCount))
        .catch(() => void queryClient.invalidateQueries({ queryKey: ["notifications"] }))
    }
    if (n.link) {
      setOpen(false)
      router.push(n.link)
    }
  }

  const handleDelete = (n: INotification) => {
    updateLists((items) => items.filter((item) => item.id !== n.id))
    if (!n.isRead) setUnread(unreadCount - 1)
    void deleteNotification(n.id)
      .then((r) => r.success && r.data && setUnread(r.data.unreadCount))
      .catch(() => {
        toast.error("Couldn't delete that notification.")
        void queryClient.invalidateQueries({ queryKey: ["notifications"] })
      })
  }

  const handleMarkAll = () => {
    updateLists((items) => items.map((item) => ({ ...item, isRead: true })))
    setUnread(0)
    void markAllNotificationsRead().catch(() => {
      toast.error("Couldn't mark notifications as read.")
      void queryClient.invalidateQueries({ queryKey: ["notifications"] })
    })
  }

  const items = list.data?.pages.flatMap((page) => page.items) ?? []
  const visible = filter === "unread" ? items.filter((n) => !n.isRead) : items
  const todayKey = clinicDateKey(new Date())
  const groups = [
    { label: "Today", items: visible.filter((n) => clinicDateKey(n.createdAt) === todayKey) },
    { label: "Earlier", items: visible.filter((n) => clinicDateKey(n.createdAt) !== todayKey) },
  ].filter((g) => g.items.length)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("relative rounded-full", className)}
          aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-background">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={8} collisionPadding={8} className="w-[min(24rem,calc(100vw-1rem))] overflow-hidden rounded-2xl p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <div>
            <p className="font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">{unreadCount ? `${unreadCount} unread` : "You're all caught up"}</p>
          </div>
          <Button variant="ghost" size="sm" className="h-8 text-teal-700 dark:text-teal-300" onClick={handleMarkAll} disabled={!unreadCount}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        </div>

        <div className="flex gap-1 border-b px-3 py-2" role="tablist" aria-label="Filter notifications">
          {(["all", "unread"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors",
                filter === f ? "bg-teal-600 text-white" : "text-muted-foreground hover:bg-muted",
              )}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="max-h-[min(28rem,65dvh)] overflow-y-auto overscroll-contain">
          {list.isPending ? (
            <div className="space-y-3 p-4" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : list.isError && items.length === 0 ? (
            <div className="space-y-3 p-6 text-center text-sm text-muted-foreground">
              <p>Couldn&apos;t load notifications.</p>
              <Button size="sm" variant="outline" onClick={() => void list.refetch()}>Try again</Button>
            </div>
          ) : groups.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <BellOff className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium">{filter === "unread" ? "No unread notifications" : "No notifications yet"}</p>
              <p className="text-xs text-muted-foreground">Bookings, payments, reminders and updates will show up here.</p>
            </div>
          ) : (
            <>
              {groups.map((group) => (
                <section key={group.label}>
                  <p className="sticky top-0 z-10 bg-popover/95 px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur">
                    {group.label}
                  </p>
                  <ul className="divide-y divide-border/60">
                    {group.items.map((n) => (
                      <NotificationItem key={n.id} notification={n} onOpen={handleOpenItem} onDelete={handleDelete} />
                    ))}
                  </ul>
                </section>
              ))}
              {list.hasNextPage && (
                <div className="border-t p-2">
                  <Button variant="ghost" size="sm" className="w-full" onClick={() => void list.fetchNextPage()} disabled={list.isFetchingNextPage}>
                    {list.isFetchingNextPage ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Load older
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export default NotificationBell
