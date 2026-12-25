import ComingSoonPage from "@/components/modules/Home/ComingSoonPage"
import { Pill } from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Medicine" }

const MedicinePage = () => (
  <ComingSoonPage
    icon={Pill}
    eyebrow="Medicine"
    title="Order medicine from your prescription"
    description="Turn a prescription from your Queueless doctor into a pharmacy order in a couple of taps, delivered to your door."
    plans={["Order directly from a digital prescription", "Partner pharmacies with verified stock", "Refill reminders for ongoing medicine", "Delivery tracking"]}
  />
)

export default MedicinePage
