"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { type UserRole } from "@/lib/authUtils"
import { changePasswordAction, forgetPasswordAction, resetPasswordAction } from "@/services/profile.services"
import { KeyRound, Loader2, ShieldCheck } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import AuthShell from "./AuthShell"
import { OtpField, PasswordChecklist, PasswordField, getPasswordError } from "./PasswordField"

const RESEND_COOLDOWN_SECONDS = 60

type ResetPasswordFormProps =
  | {
      /** Signed in with a temporary password (e.g. a doctor/admin created by an admin). */
      mode: "first-login"
      name: string
      role: UserRole
      dashboardHref: string
    }
  | {
      /** Logged out, resetting with the emailed code. */
      mode: "otp"
      email: string
    }

const ROLE_LABEL: Partial<Record<UserRole, string>> = {
  DOCTOR: "doctor",
  ADMIN: "admin",
  SUPER_ADMIN: "super admin",
}

const ResetPasswordForm = (props: ResetPasswordFormProps) => {
  const isFirstLogin = props.mode === "first-login"
  const [otp, setOtp] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const validate = () => {
    const next: Record<string, string> = {}
    if (isFirstLogin && !currentPassword) next.currentPassword = "Enter the temporary password you signed in with"
    if (!isFirstLogin && otp.length !== 6) next.otp = "Enter the 6-digit code from your email"
    const passwordError = getPasswordError(newPassword)
    if (passwordError) next.newPassword = `Password needs: ${passwordError.toLowerCase()}`
    else if (isFirstLogin && newPassword === currentPassword) next.newPassword = "Choose a password different from the temporary one"
    if (confirmPassword !== newPassword) next.confirmPassword = "Passwords don't match"
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setServerError(null)
    if (!validate()) return

    setIsPending(true)
    try {
      if (props.mode === "first-login") {
        const result = await changePasswordAction({ currentPassword, newPassword })
        if (!result.success) {
          setServerError(result.message)
          return
        }
        toast.success("Password set. Welcome aboard!")
        // Full navigation so the proxy sees the refreshed session (needPasswordChange is now false).
        window.location.replace(props.dashboardHref)
        return
      }

      const result = await resetPasswordAction({ email: props.email, otp, newPassword })
      if (!result.success) {
        setServerError(result.message)
        return
      }
      toast.success("Password reset. Log in with your new password.")
      window.location.replace(`/login?${new URLSearchParams({ email: props.email }).toString()}`)
    } finally {
      setIsPending(false)
    }
  }

  const handleResend = async () => {
    if (props.mode !== "otp" || cooldown > 0) return
    setIsResending(true)
    const result = await forgetPasswordAction(props.email)
    setIsResending(false)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    setOtp("")
    setCooldown(RESEND_COOLDOWN_SECONDS)
    toast.success("A new code is on its way")
  }

  const form = (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {props.mode === "otp" ? (
        <div className="space-y-2">
          <OtpField value={otp} onChange={setOtp} error={errors.otp} />
          <p className="text-center text-xs text-muted-foreground">
            The code expires 10 minutes after it&apos;s sent.{" "}
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || isResending}
              className="font-medium text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
            >
              {isResending ? "Sending..." : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </p>
        </div>
      ) : (
        <PasswordField
          id="current-password"
          label="Temporary password"
          value={currentPassword}
          onChange={setCurrentPassword}
          error={errors.currentPassword}
          autoComplete="current-password"
          placeholder="The password you just signed in with"
        />
      )}

      <div className="space-y-2">
        <PasswordField
          id="new-password"
          label="New password"
          value={newPassword}
          onChange={setNewPassword}
          error={errors.newPassword}
          autoComplete="new-password"
        />
        <PasswordChecklist password={newPassword} />
      </div>

      <PasswordField
        id="confirm-password"
        label="Confirm new password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        error={errors.confirmPassword}
        autoComplete="new-password"
      />

      {serverError && (
        <Alert variant="destructive">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" className="w-full" size="lg" disabled={isPending}>
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {isPending ? "Saving..." : isFirstLogin ? "Set password & continue" : "Reset password"}
      </Button>
    </form>
  )

  if (props.mode === "first-login") {
    const roleLabel = ROLE_LABEL[props.role]
    return (
      <AuthShell
        icon={ShieldCheck}
        title={`Welcome, ${props.name.split(" ")[0]}`}
        description={
          <>
            Your {roleLabel ? `${roleLabel} ` : ""}account was created with a temporary password. Set your own
            password to continue to your dashboard.
          </>
        }
        steps={[
          { label: "Verify email", state: "done" },
          { label: "Set password", state: "current" },
          { label: "Dashboard", state: "todo" },
        ]}
      >
        {form}
      </AuthShell>
    )
  }

  return (
    <AuthShell
      icon={KeyRound}
      title="Reset your password"
      description={
        <>
          We sent a 6-digit code to <span className="font-medium text-foreground">{props.email}</span>.
        </>
      }
      footer={
        <span>
          Wrong email?{" "}
          <Link href="/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
            Start over
          </Link>
        </span>
      }
    >
      {form}
    </AuthShell>
  )
}

export default ResetPasswordForm
