import ComingSoonPage from "@/components/modules/Home/ComingSoonPage"
import { HandHeart } from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "NGO Partners" }

const NgosPage = () => (
  <ComingSoonPage
    icon={HandHeart}
    eyebrow="NGO partners"
    title="Bringing care to communities that need it"
    description="We're partnering with NGOs to offer subsidised consultations and health camps — with the same no-waiting-room booking."
    plans={["Subsidised consultations through partner NGOs", "Community health camps with time-slot booking", "Volunteer doctor programmes", "Impact reports for partners"]}
  />
)

export default NgosPage
