"use client"

import { FormInput } from "@/components/shared/form/FormInput"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CardContent, CardFooter } from "@/components/ui/card"
import { updateMyPatientProfileAction, updateMyProfileAction } from "@/services/profile.services"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

interface ProfileDetailsFormProps {
  initial: { name: string; contactNumber?: string | null; address?: string | null }
  /** Admin profiles have no address. */
  showAddress: boolean
  onDone: () => void
  /**
   * Patients only. Gender is stored in the health record, which the backend can only create
   * together with date of birth, blood group, height and weight — so without a record we link there.
   */
  gender?: { value: Gender | null; hasHealthRecord: boolean }
}

type Gender = "MALE" | "FEMALE" | "OTHER"

// Same rules as the backend's updateMyProfileZodSchema.
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{9,16}$/

/** Name, contact number and (patients/doctors) address — for every role. */
const ProfileDetailsForm = ({ initial, showAddress, onDone, gender }: ProfileDetailsFormProps) => {
  const queryClient = useQueryClient()
  const router = useRouter()
  const [values, setValues] = useState({
    name: initial.name,
    contactNumber: initial.contactNumber ?? "",
    address: initial.address ?? "",
  })
  const [genderValue, setGenderValue] = useState<Gender | "">(gender?.value ?? "")
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({})

  const { mutateAsync, isPending: isSavingProfile } = useMutation({ mutationFn: updateMyProfileAction })
  const { mutateAsync: saveHealthData, isPending: isSavingGender } = useMutation({ mutationFn: updateMyPatientProfileAction })
  const isPending = isSavingProfile || isSavingGender

  const set = (field: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const name = values.name.trim()
    const contactNumber = values.contactNumber.trim()
    const address = values.address.trim()

    const nextErrors: typeof errors = {}
    if (name.length < 2) nextErrors.name = "Name must be at least 2 characters"
    else if (name.length > 100) nextErrors.name = "Name must be at most 100 characters"
    if (contactNumber && !PHONE_PATTERN.test(contactNumber)) nextErrors.contactNumber = "Enter a valid phone number, e.g. 01712345678"
    if (address.length > 200) nextErrors.address = "Address must be at most 200 characters"
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    // Empty contact/address clears them.
    const payload: Record<string, string> = { name, contactNumber }
    if (showAddress) payload.address = address

    const formData = new FormData()
    formData.append("data", JSON.stringify(payload))
    const result = await mutateAsync(formData)
    if (!result.success) {
      toast.error(result.message)
      return
    }

    if (gender?.hasHealthRecord && genderValue && genderValue !== gender.value) {
      const genderData = new FormData()
      genderData.append("data", JSON.stringify({ patientHealthData: { gender: genderValue } }))
      const genderResult = await saveHealthData(genderData)
      if (!genderResult.success) {
        void queryClient.invalidateQueries({ queryKey: ["me"] })
        toast.error(`Details saved, but gender wasn't: ${genderResult.message}`)
        return
      }
    }

    toast.success("Profile updated")
    void queryClient.invalidateQueries({ queryKey: ["me"] })
    router.refresh() // name in navbar + sidebar
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <FormInput
          id="profile-name"
          label="Full name"
          autoComplete="name"
          value={values.name}
          onChange={set("name")}
          error={errors.name}
          className={gender ? undefined : "sm:col-span-2"}
        />
        {gender && (
          <div className="space-y-1.5">
            <Label htmlFor="profile-gender">Gender</Label>
            {gender.hasHealthRecord ? (
              <Select value={genderValue} onValueChange={(v) => setGenderValue(v as Gender)}>
                <SelectTrigger id="profile-gender" className="w-full"><SelectValue placeholder="Select gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Male</SelectItem>
                  <SelectItem value="FEMALE">Female</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
                Saved with your health record.{" "}
                <Link href="/dashboard/health-records" className="font-medium text-primary hover:underline">Add it</Link>
              </p>
            )}
          </div>
        )}
        <FormInput
          id="profile-contact"
          label="Contact number"
          type="tel"
          autoComplete="tel"
          placeholder="01XXXXXXXXX"
          value={values.contactNumber}
          onChange={set("contactNumber")}
          error={errors.contactNumber}
          hint="Leave empty to remove it"
        />
        {showAddress && (
          <FormInput
            id="profile-address"
            label="Address"
            autoComplete="street-address"
            value={values.address}
            onChange={set("address")}
            error={errors.address}
          />
        )}
      </CardContent>
      <CardFooter className="mt-6 justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone} disabled={isPending}>Cancel</Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "Saving..." : "Save changes"}
        </Button>
      </CardFooter>
    </form>
  )
}

export default ProfileDetailsForm
