"use client"

import { FormInput, FormTextarea, zodFieldErrors } from "@/components/shared/form/FormInput"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { updatePatientAction } from "@/services/patient.services"
import { type IAdminPatient } from "@/types/patient.types"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { z } from "zod"

// Mirrors the backend's adminUpdatePatientZodSchema.
const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  contactNumber: z.string().trim().max(20, "Contact number must be less than 20 characters"),
  address: z.string().trim().max(200, "Address must be less than 200 characters"),
})

interface EditPatientDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  patient: IAdminPatient | null
}

const emptyValues = { name: "", contactNumber: "", address: "" }

/** Admins correct a patient's contact details. Medical data stays with the patient. */
const EditPatientDialog = ({ open, onOpenChange, patient }: EditPatientDialogProps) => {
  const queryClient = useQueryClient()
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [prevKey, setPrevKey] = useState<string | null>(null)

  // Reset the form whenever the dialog opens for a different patient.
  const key = open && patient ? patient.id : null
  if (key !== prevKey) {
    setPrevKey(key)
    setErrors({})
    setValues(
      patient
        ? { name: patient.name, contactNumber: patient.contactNumber ?? "", address: patient.address ?? "" }
        : emptyValues,
    )
  }

  const { mutateAsync, isPending } = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse(values)
      if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error.issues) }
      return updatePatientAction(patient!.id, {
        name: parsed.data.name,
        contactNumber: parsed.data.contactNumber || null,
        address: parsed.data.address || null,
      })
    },
  })

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!patient) return
    const result = await mutateAsync()

    if ("fieldErrors" in result) {
      setErrors(result.fieldErrors)
      return
    }
    if (!result.success) {
      toast.error(result.message)
      return
    }

    toast.success("Patient updated")
    onOpenChange(false)
    void queryClient.invalidateQueries({ queryKey: ["patients"] })
    void queryClient.invalidateQueries({ queryKey: ["patient", patient.id] })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit patient</DialogTitle>
            <DialogDescription>
              Correct {patient?.email ?? "this patient"}&apos;s contact details. Email and health records can only be changed by the patient.
            </DialogDescription>
          </DialogHeader>

          <FormInput
            id="patient-name"
            label="Full name"
            value={values.name}
            onChange={(event) => setValues((prev) => ({ ...prev, name: event.target.value }))}
            error={errors.name}
            autoComplete="off"
          />
          <FormInput
            id="patient-contact"
            label="Contact number (optional)"
            value={values.contactNumber}
            onChange={(event) => setValues((prev) => ({ ...prev, contactNumber: event.target.value }))}
            error={errors.contactNumber}
            placeholder="01XXXXXXXXX"
          />
          <FormTextarea
            id="patient-address"
            label="Address (optional)"
            value={values.address}
            onChange={(event) => setValues((prev) => ({ ...prev, address: event.target.value }))}
            error={errors.address}
            rows={3}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default EditPatientDialog
