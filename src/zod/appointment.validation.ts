import { type IBookAppointmentPayload } from "@/types/appointment.types"
import { z } from "zod"

export const bookAppointmentServerZodSchema = z.object({
  doctorId: z.uuid("Doctor id must be a valid UUID"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a session date"),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a session time"),
}) satisfies z.ZodType<IBookAppointmentPayload>
