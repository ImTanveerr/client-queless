"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { verifyEmailAction } from "@/services/profile.services"
import { Loader2, MailCheck } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
import AuthShell from "./AuthShell"
import { OtpField } from "./PasswordField"

const VerifyEmailForm = ({ email }: { email: string }) => {
  const [otp, setOtp] = useState("")
  const [error, setError] = useState<string>()
  const [serverError, setServerError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  const loginHref = `/login?${new URLSearchParams({ email }).toString()}`

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setServerError(null)
    if (otp.length !== 6) {
      setError("Enter the 6-digit code from your email")
      return
    }
    setError(undefined)

    setIsPending(true)
    const result = await verifyEmailAction({ email, otp })
    setIsPending(false)

    if (!result.success) {
      setServerError(result.message)
      return
    }

    toast.success("Email verified. Log in to continue.")
    window.location.replace(loginHref)
  }

  return (
    <AuthShell
      icon={MailCheck}
      title="Verify your email"
      description={
        <>
          We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>. It expires in 10 minutes.
        </>
      }
      footer={
        <span className="text-center">
          Code expired or didn&apos;t arrive?{" "}
          <Link href={loginHref} className="font-medium text-primary underline-offset-4 hover:underline">
            Log in again
          </Link>{" "}
          to get a new one.
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <OtpField value={otp} onChange={setOtp} error={error} />

        {serverError && (
          <Alert variant="destructive">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="w-full" size="lg" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "Verifying..." : "Verify email"}
        </Button>
      </form>
    </AuthShell>
  )
}

export default VerifyEmailForm
