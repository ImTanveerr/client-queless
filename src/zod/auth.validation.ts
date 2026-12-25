import { z } from "zod";

export const loginZodSchema = z.object({
    email : z.email("Invalid email address"),
    // Login only checks presence: admin-created accounts can have 6-character temporary
    // passwords, and strength rules belong on sign-up / password change, not on login.
    password : z.string()
        .min(1, "Password is required")
        // .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        // .regex(/[a-z]/, "Password must contain at least one lowercase letter")
        // .regex(/[0-9]/, "Password must contain at least one number")
        // .regex(/[@$!%*?&]/, "Password must contain at least one special character (@, $, !, %, *, ?, &)")
})

export type ILoginPayload = z.infer<typeof loginZodSchema>;