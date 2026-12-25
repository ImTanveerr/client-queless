"use client"

import { findSession, useLiveQueue } from "@/hooks/useLiveQueue"
import { cn } from "@/lib/utils"
import { Radio } from "lucide-react"
import Link from "next/link"

/**
 * Live "where am I in the queue" strip for a patient's appointment today.
 * Render it only for today's scheduled or in-progress visits.
 */
const MyQueuePosition = ({ doctorId, serial, sessionStart }: { doctorId: string; serial: number; sessionStart: string }) => {
  const { snapshot, connection } = useLiveQueue(doctorId)
  const session = findSession(snapshot, sessionStart)
  if (!session) return null

  const isMyTurn = session.nowServing === serial
  const ahead = session.waiting.filter((s) => s < serial).length
  const isWaiting = session.waiting.includes(serial)
  if (!isMyTurn && !isWaiting) return null

  const message = isMyTurn
    ? "It's your turn. Please go in."
    : ahead === 0
      ? "You're next."
      : `${ahead} patient${ahead === 1 ? "" : "s"} ahead of you.`

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2.5 text-sm",
        isMyTurn || ahead === 0
          ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
          : "border-primary/30 bg-primary/5",
      )}
      role="status"
      aria-live="polite"
    >
      <Radio className={cn("size-4 shrink-0", connection === "live" ? "text-emerald-600" : "text-muted-foreground")} aria-hidden="true" />
      <span>
        {session.nowServing ? (
          <>Now serving <strong className="font-mono">#{session.nowServing}</strong> · </>
        ) : null}
        <strong>{message}</strong>
      </span>
      <Link href={`/queue/${doctorId}`} className="ml-auto text-xs font-medium text-primary underline-offset-4 hover:underline" target="_blank">
        Live screen
      </Link>
    </div>
  )
}

export default MyQueuePosition
