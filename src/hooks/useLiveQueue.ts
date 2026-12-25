"use client"

import { queueStreamUrl } from "@/services/queue.services"
import { type IQueueSnapshot } from "@/types/queue.types"
import { useEffect, useState } from "react"

export type LiveQueueConnection = "connecting" | "live" | "reconnecting"

/**
 * A doctor's live queue, kept up to date over Server-Sent Events. EventSource reconnects by itself
 * after a drop; `connection` says whether the numbers on screen are current.
 */
export const useLiveQueue = (doctorId: string | null | undefined, initial: IQueueSnapshot | null = null) => {
  const [snapshot, setSnapshot] = useState<IQueueSnapshot | null>(initial)
  const [connection, setConnection] = useState<LiveQueueConnection>("connecting")

  useEffect(() => {
    if (!doctorId) return
    const source = new EventSource(queueStreamUrl(doctorId))

    const onQueue = (event: MessageEvent<string>) => {
      try {
        setSnapshot(JSON.parse(event.data) as IQueueSnapshot)
        setConnection("live")
      } catch {
        // Ignore a malformed message; the next one replaces it.
      }
    }
    source.addEventListener("queue", onQueue)
    source.onerror = () => setConnection("reconnecting")

    return () => {
      source.removeEventListener("queue", onQueue)
      source.close()
    }
  }, [doctorId])

  return { snapshot, connection }
}

/** The session a booking belongs to, matched by its start time. */
export const findSession = (snapshot: IQueueSnapshot | null, sessionStart?: string | null) => {
  if (!snapshot || !sessionStart) return null
  const start = new Date(sessionStart).getTime()
  return snapshot.sessions.find((s) => new Date(s.start).getTime() === start) ?? null
}
