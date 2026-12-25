import PaymentResult from "@/components/modules/Patient/Appointments/PaymentResult"
import { Button } from "@/components/ui/button"
import Link from "next/link"

/** Stripe Checkout redirects here after payment with ?session_id=cs_... */
const PaymentSuccessPage = async ({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) => {
  const { session_id: sessionId } = await searchParams

  if (!sessionId) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-16 text-center">
        <h1 className="text-xl font-semibold">No payment to confirm</h1>
        <p className="text-sm text-muted-foreground">Open this page from Stripe after paying, or check your appointments.</p>
        <Button asChild>
          <Link href="/dashboard/my-appointments">Go to my appointments</Link>
        </Button>
      </div>
    )
  }

  return <PaymentResult sessionId={sessionId} />
}

export default PaymentSuccessPage
