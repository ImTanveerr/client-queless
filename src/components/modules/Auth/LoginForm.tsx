"use client"

import { loginAction } from "@/app/(commonLayout)/(authRouteGroup)/login/_action";
import { FormInput } from "@/components/shared/form/FormInput";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { isSafeRelativePath } from "@/lib/authUtils";
import { LogIn, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { z } from "zod";
import AuthShell from "./AuthShell";
import { PasswordField } from "./PasswordField";

interface LoginFormProps {
    redirectPath ?: string;
    defaultEmail ?: string;
}

const emailSchema = z.email("Enter a valid email address");

const subscribeNoop = () => () => {};

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const LoginForm = ({ redirectPath, defaultEmail = "" }: LoginFormProps) => {
    const [email, setEmail] = useState(defaultEmail);
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
    const [serverError, setServerError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);
    const [isGooglePending, setIsGooglePending] = useState(false);
    // False until React has hydrated. Before that, clicks do nothing and pressing the button would
    // fall back to a plain HTML form submit (which just reloads /login), so keep it disabled.
    const isReady = useSyncExternalStore(subscribeNoop, () => true, () => false);

    useEffect(() => {
        // Back button from Google restores this page from the bfcache: clear the stuck spinner.
        const onPageShow = (event: PageTransitionEvent) => {
            if (event.persisted) {
                setIsGooglePending(false);
                setIsPending(false);
            }
        };
        window.addEventListener("pageshow", onPageShow);
        return () => window.removeEventListener("pageshow", onPageShow);
    }, []);

    // Only honour same-site paths (the server action re-checks this against the user's role).
    const safeRedirect = redirectPath && isSafeRelativePath(redirectPath) ? redirectPath : undefined;

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setServerError(null);

        const nextErrors: typeof errors = {};
        const parsedEmail = emailSchema.safeParse(email.trim());
        if (!parsedEmail.success) nextErrors.email = parsedEmail.error.issues[0]?.message;
        if (!password) nextErrors.password = "Enter your password";
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;

        setIsPending(true);
        try {
            const result = await loginAction({ email: email.trim(), password }, safeRedirect);
            if (!result.success) {
                setServerError(result.message);
                setIsPending(false);
                return;
            }
            // Full page load (not router.push) so the proxy and dashboard layout see the new
            // session cookies straight away. The button stays in its loading state until then.
            window.location.assign(result.redirectTo);
        } catch {
            setServerError("Something went wrong while logging in. Please try again.");
            setIsPending(false);
        }
    };

  return (
    <AuthShell
      icon={LogIn}
      title="Welcome back"
      description={
        safeRedirect
          ? "Please log in to continue to that page."
          : "Log in to book appointments and manage your health."
      }
      footer={
        <span>
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
            Create one free
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} method="post" noValidate className="space-y-4">
        <FormInput
          id="login-email"
          name=""
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          autoFocus={!defaultEmail}
        />

        <div className="space-y-1.5">
          <PasswordField
            id="login-password"
            label="Password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="current-password"
            placeholder="Your password"
          />
          <div className="text-right">
            <Link
              href={email.trim() ? `/forgot-password?${new URLSearchParams({ email: email.trim() })}` : "/forgot-password"}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        {serverError && (
          <Alert variant="destructive" aria-live="polite">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="w-full" size="lg" disabled={!isReady || isPending || isGooglePending}>
          {(isPending || !isReady) && <Loader2 className="h-4 w-4 animate-spin" />}
          {!isReady ? "Loading..." : isPending ? "Logging in..." : "Log in"}
        </Button>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={!isReady || isPending || isGooglePending}
        onClick={() => {
          setIsGooglePending(true);
          // Full-page jump to the backend's Google login (another origin), not a Next.js page.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login/google`;
        }}
      >
        {isGooglePending ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
        Continue with Google
      </Button>
    </AuthShell>
  );
}

export default LoginForm
