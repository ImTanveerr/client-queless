import { type IQueueSnapshot } from "@/types/queue.types"

/** Public live-queue snapshot for a doctor. Null when the doctor doesn't exist or the API is down. */
export const getQueueSnapshot = async (doctorId: string): Promise<IQueueSnapshot | null> => {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/queue/${encodeURIComponent(doctorId)}`, {
      cache: "no-store",
    })
    if (!res.ok) return null
    const body = (await res.json()) as { data?: IQueueSnapshot }
    return body.data ?? null
  } catch {
    return null
  }
}

export const queueStreamUrl = (doctorId: string) =>
  `${process.env.NEXT_PUBLIC_API_BASE_URL}/queue/${encodeURIComponent(doctorId)}/stream`
