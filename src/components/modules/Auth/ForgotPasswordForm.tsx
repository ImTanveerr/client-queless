"use client"

import { FormInput } from "@/components/shared/form/FormInput"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { forgetPasswordAction } from "@/services/profile.services"
import { Loader2, LockKeyhole } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { z } from "zod"
import AuthShell from "./AuthShell"

const emailSchema = z.email("Enter a valid email address")

const ForgotPasswordForm = ({ defaultEmail = "" }: { defaultEmail?: string }) => {
  const router = useRouter()
  const [email, setEmail] = useState(defaultEmail)
  const [error, setError] = useState<string>()
  const [serverError, setServerError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setServerError(null)
    const parsed = emailSchema.safeParse(email.trim())
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    setError(undefined)

    setIsPending(true)
    const result = await forgetPasswordAction(parsed.data)
    setIsPending(false)

    if (!result.success) {
      setServerError(
        result.message === "Email not verified"
          ? "This email hasn't been verified yet. Log in once to receive a verification code, verify it, then try again."
          : result.message,
      )
      return
    }

    router.push(`/reset-password?${new URLSearchParams({ email: parsed.data }).toString()}`)
  }

  return (
    <AuthShell
      icon={LockKeyhole}
      title="Forgot your password?"
      description="Enter your account email and we'll send you a 6-digit code to reset it."
      footer={
        <span>
          Remembered it?{" "}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Back to log in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormInput
          id="forgot-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={error}
        />

        {serverError && (
          <Alert variant="destructive">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="w-full" size="lg" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "Sending code..." : "Send reset code"}
        </Button>
      </form>
    </AuthShell>
  )
}

export default ForgotPasswordForm
