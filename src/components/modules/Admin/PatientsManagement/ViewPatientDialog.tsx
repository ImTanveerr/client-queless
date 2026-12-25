"use client"

import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/shared/cell/AppointmentStatusBadge"
import StatusBadgeCell from "@/components/shared/cell/StatusBadgeCell"
import UserInfoCell from "@/components/shared/cell/UserInfoCell"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { formatClinicDateTime } from "@/lib/clinicTime"
import { formatCurrency, formatDate } from "@/lib/format"
import { getPatientByIdAction } from "@/services/patient.services"
import { UserStatus } from "@/types/doctor.types"
import { type IPatientHealthData } from "@/types/patient.types"
import { useQuery } from "@tanstack/react-query"
import { AlertCircle, FileText } from "lucide-react"
import { BLOOD_GROUP_LABEL } from "./patientLabels"

interface ViewPatientDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  patientId?: string
}

const yesNo = (value?: boolean) => (value ? "Yes" : "No")

const ageFrom = (dateOfBirth?: string) => {
  if (!dateOfBirth) return null
  const dob = new Date(dateOfBirth)
  if (Number.isNaN(dob.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - dob.getFullYear()
  if (now < new Date(now.getFullYear(), dob.getMonth(), dob.getDate())) age--
  return age
}

const Field = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div>
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="text-sm font-medium">{value || "—"}</dd>
  </div>
)

const HealthSection = ({ health }: { health?: IPatientHealthData | null }) => {
  if (!health) {
    return <p className="text-sm text-muted-foreground">The patient hasn&apos;t filled in their health profile yet.</p>
  }
  const age = ageFrom(health.dateOfBirth)
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Field label="Gender" value={<span className="capitalize">{health.gender.toLowerCase()}</span>} />
      <Field label="Date of birth" value={`${formatDate(health.dateOfBirth)}${age !== null ? ` (${age} yrs)` : ""}`} />
      <Field label="Blood group" value={BLOOD_GROUP_LABEL[health.bloodGroup]} />
      <Field label="Height / weight" value={`${health.height || "—"} / ${health.weight || "—"}`} />
      <Field label="Allergies" value={yesNo(health.hasAllergies)} />
      <Field label="Diabetes" value={yesNo(health.hasDiabetes)} />
      <Field label="Smoker" value={yesNo(health.smokingStatus)} />
      <Field label="Past surgeries" value={yesNo(health.hasPastSurgeries)} />
      <Field label="Pregnant" value={yesNo(health.pregnancyStatus)} />
      <Field label="Recent anxiety" value={yesNo(health.recentAnxiety)} />
      <Field label="Recent depression" value={yesNo(health.recentDepression)} />
      <Field label="Marital status" value={health.maritalStatus} />
      <Field label="Diet" value={health.dietaryPreferences} />
      <Field label="Immunization" value={health.immunizationStatus} />
      <div className="col-span-2">
        <Field label="Mental health history" value={health.mentalHealthHistory} />
      </div>
    </dl>
  )
}

/** Read-only admin view of one patient: account, health profile, reports and visit history. */
const ViewPatientDialog = ({ open, onOpenChange, patientId }: ViewPatientDialogProps) => {
  const { data, isLoading } = useQuery({
    queryKey: ["patient", patientId],
    queryFn: () => getPatientByIdAction(patientId!),
    enabled: open && !!patientId,
    staleTime: 1000 * 30,
  })

  const patient = data?.success ? data.data : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <DialogHeader className="shrink-0 border-b px-6 py-5 pr-14">
          <DialogTitle>Patient profile</DialogTitle>
          <DialogDescription>Account, health profile, medical reports and visit history.</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="space-y-5 px-6 py-5">
            {isLoading && (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-40 w-full" />
              </div>
            )}

            {data && !data.success && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{data.message}</AlertDescription>
              </Alert>
            )}

            {patient && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border p-4">
                  <UserInfoCell name={patient.name} email={patient.email} profilePhoto={patient.profilePhoto ?? undefined} />
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadgeCell status={patient.user.status as UserStatus} />
                    <Badge variant={patient.user.emailVerified ? "secondary" : "outline"}>
                      {patient.user.emailVerified ? "Email verified" : "Email not verified"}
                    </Badge>
                  </div>
                  <dl className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
                    <Field label="Contact" value={patient.contactNumber} />
                    <Field label="Address" value={patient.address} />
                    <Field label="Joined" value={formatDate(patient.createdAt)} />
                    <Field label="Last updated" value={formatDate(patient.updatedAt)} />
                  </dl>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
                    { label: "Upcoming", value: patient.appointmentSummary.SCHEDULED + patient.appointmentSummary.INPROGRESS },
                    { label: "Completed", value: patient.appointmentSummary.COMPLETED },
                    { label: "Cancelled", value: patient.appointmentSummary.CANCELED },
                    { label: "Prescriptions", value: patient._count.prescriptions },
                    { label: "Total paid", value: formatCurrency(patient.appointmentSummary.totalPaid) },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                      <p className="text-lg font-semibold tabular-nums">{item.value}</p>
                    </div>
                  ))}
                </div>

                <section className="rounded-lg border p-4">
                  <h3 className="mb-3 text-sm font-semibold">Health profile</h3>
                  <HealthSection health={patient.patientHealthData} />
                </section>

                <section className="rounded-lg border p-4">
                  <h3 className="mb-3 text-sm font-semibold">Medical reports ({patient.medicalReports.length})</h3>
                  {patient.medicalReports.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No reports uploaded.</p>
                  ) : (
                    <ul className="space-y-2">
                      {patient.medicalReports.map((report) => (
                        <li key={report.id} className="flex items-center justify-between gap-2 text-sm">
                          <a
                            href={`/api/reports/${report.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 truncate text-primary hover:underline"
                          >
                            <FileText className="size-4 shrink-0" />
                            {report.reportName}
                          </a>
                          <span className="shrink-0 text-xs text-muted-foreground">{formatDate(report.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-lg border p-4">
                  <h3 className="mb-3 text-sm font-semibold">
                    Recent appointments
                    {patient._count.appointments > patient.appointments.length &&
                      ` (latest ${patient.appointments.length} of ${patient._count.appointments})`}
                  </h3>
                  {patient.appointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No appointments yet.</p>
                  ) : (
                    <ul className="divide-y">
                      {patient.appointments.map((appointment) => (
                        <li key={appointment.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
                          <div className="min-w-48 flex-1">
                            <p className="font-medium">{appointment.doctor?.name ?? "Doctor"}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatClinicDateTime(appointment.expectedTime)}
                              {appointment.tokenCode ? ` · ${appointment.tokenCode}` : ""}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <AppointmentStatusBadge status={appointment.status} />
                            <PaymentStatusBadge status={appointment.paymentStatus} />
                          </div>
                          <span className="w-24 text-right tabular-nums">{formatCurrency(appointment.payment?.amount)}</span>
                          <div className="flex gap-3 text-xs">
                            {appointment.payment && appointment.payment.status !== "UNPAID" && (
                              <a href={`/api/invoices/${appointment.id}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Invoice
                              </a>
                            )}
                            {appointment.prescription?.pdfUrl && (
                              <a href={`/api/prescriptions/${appointment.prescription.id}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Prescription
                              </a>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ViewPatientDialog
