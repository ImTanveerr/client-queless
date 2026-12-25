"use client"

import { FormInput } from "@/components/shared/form/FormInput"
import PageHeader from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { changePasswordAction } from "@/services/profile.services"
import { useMutation } from "@tanstack/react-query"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

const empty = { currentPassword: "", newPassword: "", confirmPassword: "" }

const ChangePasswordForm = () => {
  const router = useRouter()
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState<Partial<typeof empty>>({})
  const [showPasswords, setShowPasswords] = useState(false)

  const { mutateAsync, isPending } = useMutation({ mutationFn: changePasswordAction })

  const set = (field: keyof typeof empty) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const nextErrors: Partial<typeof empty> = {}
    if (!values.currentPassword) nextErrors.currentPassword = "Enter your current password"
    if (values.newPassword.length < 8) nextErrors.newPassword = "Use at least 8 characters"
    else if (values.newPassword === values.currentPassword) nextErrors.newPassword = "New password must be different"
    if (values.confirmPassword !== values.newPassword) nextErrors.confirmPassword = "Passwords don't match"
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const result = await mutateAsync({ currentPassword: values.currentPassword, newPassword: values.newPassword })
    if (!result.success) {
      toast.error(result.message)
      return
    }

    toast.success("Password changed. Other devices have been signed out.")
    setValues(empty)
    router.refresh()
  }

  const type = showPasswords ? "text" : "password"

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Change Password" description="Choose a strong password you don't use anywhere else." />

      <Card>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
          <CardHeader>
            <CardTitle className="text-base">Update your password</CardTitle>
            <CardDescription>Changing it signs you out on every other device.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormInput id="currentPassword" label="Current password" type={type} autoComplete="current-password" value={values.currentPassword} onChange={set("currentPassword")} error={errors.currentPassword} />
            <FormInput id="newPassword" label="New password" type={type} autoComplete="new-password" value={values.newPassword} onChange={set("newPassword")} error={errors.newPassword} hint="At least 8 characters" />
            <FormInput id="confirmPassword" label="Confirm new password" type={type} autoComplete="new-password" value={values.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} />
            <Button type="button" variant="ghost" size="sm" className="px-0" onClick={() => setShowPasswords((v) => !v)}>
              {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPasswords ? "Hide passwords" : "Show passwords"}
            </Button>
          </CardContent>
          <CardFooter className="mt-2">
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isPending ? "Updating..." : "Change password"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}

export default ChangePasswordForm
