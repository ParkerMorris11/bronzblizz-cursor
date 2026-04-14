import { z } from "zod";

const optionalTrimmed = z
  .string()
  .trim()
  .transform((value) => (value.length === 0 ? null : value))
  .nullable()
  .optional();

export const clientSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  email: z.email().nullable().optional().or(optionalTrimmed),
  phone: optionalTrimmed,
  skinType: optionalTrimmed,
  notes: optionalTrimmed,
  marketingOptIn: z.boolean(),
});

export const appointmentSchema = z.object({
  clientId: z.string().trim().min(1),
  startsAt: z.iso.datetime(),
  serviceName: z.string().trim().min(1),
  notes: optionalTrimmed,
});

export const invoiceSchema = z.object({
  clientId: z.string().trim().min(1),
  totalAmount: z.number().positive(),
  notes: optionalTrimmed,
});

export const paymentSchema = z.object({
  clientId: z.string().trim().min(1),
  invoiceId: optionalTrimmed,
  amount: z.number().positive(),
  method: z.enum(["CASH", "CARD", "ONLINE", "OTHER"]),
  notes: optionalTrimmed,
});

export const campaignSchema = z.object({
  name: z.string().trim().min(1),
  channel: z.enum(["EMAIL", "SMS"]),
  subject: optionalTrimmed,
  body: z.string().trim().min(1),
});
