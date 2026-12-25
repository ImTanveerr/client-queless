"use client"

import { FormInput } from "@/components/shared/form/FormInput"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { registerPatientAction } from "@/services/profile.services"
import { Loader2, UserPlus } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { z } from "zod"
import AuthShell from "./AuthShell"
import { PasswordChecklist, PasswordField, getPasswordError } from "./PasswordField"

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100, "Name must be under 100 characters"),
  email: z.email("Enter a valid email address"),
})

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
)

const RegisterForm = () => {
  const router = useRouter()
  const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<React.ReactNode>(null)
  const [isPending, setIsPending] = useState(false)

  const set = (field: keyof typeof values) => (value: string) => setValues((v) => ({ ...v, [field]: value }))

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setServerError(null)

    const next: Record<string, string> = {}
    const parsed = schema.safeParse({ name: values.name, email: values.email.trim() })
    if (!parsed.success) {
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message
    }
    const passwordError = getPasswordError(values.password)
    if (passwordError) next.password = `Password needs: ${passwordError.toLowerCase()}`
    if (values.confirmPassword !== values.password) next.confirmPassword = "Passwords don't match"
    setErrors(next)
    if (Object.keys(next).length || !parsed.success) return

    setIsPending(true)
    const result = await registerPatientAction({ ...parsed.data, password: values.password })
    setIsPending(false)

    if (!result.success) {
      if (/already exists/i.test(result.message)) {
        setServerError(
          <>
            An account with this email already exists.{" "}
            <Link href={`/login?${new URLSearchParams({ email: parsed.data.email })}`} className="font-medium underline underline-offset-4">
              Log in instead
            </Link>
          </>,
        )
      } else {
        setServerError(result.message)
      }
      return
    }

    toast.success("Account created! Check your email for a verification code.")
    router.push(`/verify-email?${new URLSearchParams({ email: parsed.data.email })}`)
  }

  return (
    <AuthShell
      icon={UserPlus}
      title="Create your account"
      description="Book doctors, consult online and keep your health records in one place. It's free."
      footer={
        <span>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormInput
          id="register-name"
          label="Full name"
          autoComplete="name"
          placeholder="Your full name"
          value={values.name}
          onChange={(e) => set("name")(e.target.value)}
          error={errors.name}
        />
        <FormInput
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={(e) => set("email")(e.target.value)}
          error={errors.email}
        />
        <div className="space-y-2">
          <PasswordField
            id="register-password"
            label="Password"
            value={values.password}
            onChange={set("password")}
            error={errors.password}
            autoComplete="new-password"
          />
          {values.password && <PasswordChecklist password={values.password} />}
        </div>
        <PasswordField
          id="register-confirm"
          label="Confirm password"
          value={values.confirmPassword}
          onChange={set("confirmPassword")}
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
          {isPending ? "Creating account..." : "Create account"}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          We&apos;ll email you a 6-digit code to verify your address.
        </p>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or</span>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => {
          // Google sign-in creates a verified patient account on first use.
          // Full-page jump to the backend's Google login (another origin), not a Next.js page.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login/google`
        }}
      >
        <GoogleIcon />
        Sign up with Google
      </Button>
    </AuthShell>
  )
}

export default RegisterForm
