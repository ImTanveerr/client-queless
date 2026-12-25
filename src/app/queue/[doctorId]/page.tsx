import LiveQueueBoard from "@/components/modules/Queue/LiveQueueBoard"
import { getQueueSnapshot } from "@/services/queue.services"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

type Props = { params: Promise<{ doctorId: string }> }

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const snapshot = await getQueueSnapshot((await params).doctorId)
  return { title: snapshot ? `Live queue · ${snapshot.doctor.name}` : "Live queue" }
}

/** Public waiting-room screen (no navbar, no login). Opened from the doctor's Patient queue page. */
const LiveQueuePage = async ({ params }: Props) => {
  const { doctorId } = await params
  const snapshot = await getQueueSnapshot(doctorId)
  if (!snapshot) notFound()
  return <LiveQueueBoard doctorId={doctorId} initial={snapshot} />
}

export default LiveQueuePage
