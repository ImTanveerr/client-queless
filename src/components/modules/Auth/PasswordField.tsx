"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { Check, Eye, EyeOff, X } from "lucide-react"
import { useState } from "react"

interface PasswordFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  autoComplete: "current-password" | "new-password"
  placeholder?: string
}

export const PasswordField = ({ id, label, value, onChange, error, autoComplete, placeholder }: PasswordFieldProps) => {
  const [visible, setVisible] = useState(false)

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className={cn(error && "text-destructive")}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="pr-10"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

// better-auth's default minimum password length is 8.
export const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "An uppercase and a lowercase letter", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "A number", test: (p: string) => /\d/.test(p) },
]

export const getPasswordError = (password: string) =>
  PASSWORD_RULES.find((rule) => !rule.test(password))?.label

/** Live checklist shown under the new-password field. */
export const PasswordChecklist = ({ password }: { password: string }) => (
  <ul className="space-y-1" aria-label="Password requirements">
    {PASSWORD_RULES.map((rule) => {
      const ok = rule.test(password)
      return (
        <li key={rule.label} className={cn("flex items-center gap-2 text-xs", ok ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
          {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
          {rule.label}
        </li>
      )
    })}
  </ul>
)

interface OtpFieldProps {
  value: string
  onChange: (value: string) => void
  error?: string
}

export const OtpField = ({ value, onChange, error }: OtpFieldProps) => (
  <div className="space-y-2">
    <Label htmlFor="otp" className={cn("block text-center", error && "text-destructive")}>6-digit code</Label>
    <div className="flex justify-center">
      <InputOTP id="otp" maxLength={6} value={value} onChange={onChange} inputMode="numeric" pattern="^[0-9]*$" autoComplete="one-time-code">
        <InputOTPGroup>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <InputOTPSlot key={index} index={index} className="h-12 w-11 text-lg" />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
    {error && <p role="alert" className="text-center text-sm text-destructive">{error}</p>}
  </div>
)
