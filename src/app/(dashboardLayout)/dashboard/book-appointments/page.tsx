import AppointmentBookingConfirmation from "@/components/modules/Patient/Appointments/AppointmentBookingConfirmation"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { getPublicDoctorById } from "@/services/doctor.services"
import { type IPublicDoctorProfile } from "@/types/doctor.types"
import { AlertCircle } from "lucide-react"
import Link from "next/link"

const BookAppointmentsPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string; date?: string; startTime?: string }>
}) => {
  const params = await searchParams
  const doctorId = params.doctorId?.trim() ?? ""
  const date = params.date?.trim() ?? ""
  const startTime = params.startTime?.trim() ?? ""

  if (!doctorId || !date || !startTime) {
    return (
      <section className="mx-auto max-w-5xl space-y-4">
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Appointment details missing</AlertTitle>
          <AlertDescription>
            Select a doctor and session from the consultation pages before confirming a booking.
          </AlertDescription>
        </Alert>

        <Button asChild>
          <Link href="/consultation">Browse Doctors</Link>
        </Button>
      </section>
    )
  }

  let doctorDetails: IPublicDoctorProfile | null = null

  try {
    const response = await getPublicDoctorById(doctorId)
    doctorDetails = response.data
  } catch {
    doctorDetails = null
  }

  if (!doctorDetails) {
    return (
      <section className="mx-auto max-w-5xl space-y-4">
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Doctor details unavailable</AlertTitle>
          <AlertDescription>
            We could not load the selected doctor. Please return to consultation and try again.
          </AlertDescription>
        </Alert>

        <Button asChild>
          <Link href="/consultation">Back to Consultation</Link>
        </Button>
      </section>
    )
  }

  const selectedSession = (doctorDetails.upcomingSessions ?? []).find(
    (session) => session.date === date && session.startTime === startTime,
  )

  return (
    <section>
      <AppointmentBookingConfirmation
        doctorId={doctorId}
        date={date}
        startTime={startTime}
        doctorName={doctorDetails.name}
        doctorDesignation={doctorDetails.designation}
        doctorProfilePhoto={doctorDetails.profilePhoto ?? undefined}
        doctorWorkingPlace={doctorDetails.currentWorkingPlace}
        appointmentFee={doctorDetails.appointmentFee}
        session={selectedSession}
      />
    </section>
  )
}

export default BookAppointmentsPage