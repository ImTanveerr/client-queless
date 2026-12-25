import ComingSoonPage from "@/components/modules/Home/ComingSoonPage"
import { HeartHandshake } from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Health Plans" }

const HealthPlansPage = () => (
  <ComingSoonPage
    icon={HeartHandshake}
    eyebrow="Health plans"
    title="Care plans for you and your family"
    description="Monthly plans that bundle consultations, check-ups and discounts on tests — so regular care is simple and predictable."
    plans={["Family plans with shared consultations", "Annual check-up packages", "Discounts on diagnostics and medicine", "One dashboard for every family member"]}
  />
)

export default HealthPlansPage
