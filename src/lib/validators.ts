import { z } from "zod";

const name = z.string().trim().min(1, "Please enter a first name.").max(60, "Name is too long.");

export const searchSchema = z.object({
  inputType: z.enum(["linkedin", "handle", "manual"]),
  firstName: name,
  lastName: z.string().trim().max(60).default(""),
  company: z.string().trim().min(2, "Please enter the company name or domain.").max(200),
});

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email."),
  password: z.string().min(1, "Please enter your password.").max(200),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100),
  email: z.string().trim().email("Please enter a valid email."),
  subject: z.string().trim().min(2, "Please add a subject.").max(150),
  message: z.string().trim().min(10, "Message should be at least 10 characters.").max(5000),
  website: z.string().max(0).optional(), // honeypot
});

export const dataRemovalSchema = z.object({
  fullName: z.string().trim().min(1, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please enter the email address concerned."),
  requestType: z.enum(["erasure", "correction", "access", "withdraw_consent"]),
  details: z.string().trim().max(3000).optional(),
  confirm: z.literal(true, { errorMap: () => ({ message: "Please confirm the declaration." }) }),
  website: z.string().max(0).optional(),
});

export const paymentSchema = z.object({ packId: z.string().min(1) });
export const upgradeSchema = z.object({ plan: z.enum(["PRO"]) });

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
  q: z.string().trim().max(200).optional(),
});
