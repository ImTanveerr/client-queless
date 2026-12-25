import PatientAppointmentsList from "@/components/modules/Patient/Appointments/PatientAppointmentsList"
import { QueryError } from "@/components/shared/QueryStatus"
import { Button } from "@/components/ui/button"
import { getMyAppointments } from "@/services/appointment.services"
import { type IAppointment } from "@/types/appointment.types"
import Link from "next/link"

const getFeedbackState = (status?: string, error?: string) => {
  if (error === "payment_cancelled") {
    return {
      type: "error" as const,
      message: "Payment was cancelled. Your appointment is still saved and you can pay again anytime.",
    }
  }

  if (status === "pay_later_booked") {
    return {
      type: "success" as const,
      message: "Appointment booked successfully with pay later.",
    }
  }

  return null
}

const MyAppointmentsPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>
}) => {
  const params = await searchParams
  const feedback = getFeedbackState(params.status, params.error)

  // Don't crash the whole page if the backend is briefly unreachable.
  let appointments: IAppointment[] | null = null
  try {
    appointments = (await getMyAppointments()).data
  } catch {
    appointments = null
  }

  if (!appointments) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <QueryError message="We couldn't load your appointments right now. Please try again in a moment." />
        <Button asChild variant="outline">
          <Link href="/dashboard/my-appointments">Try again</Link>
        </Button>
      </div>
    )
  }

  return (
    <PatientAppointmentsList
      appointments={appointments}
      feedbackType={feedback?.type}
      feedbackMessage={feedback?.message}
    />
  )
}

export default MyAppointmentsPage