import { z } from "zod";

export const strongPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .regex(/[a-z]/, "Include at least one lowercase letter.")
  .regex(/[A-Z]/, "Include at least one uppercase letter.")
  .regex(/\d/, "Include at least one number.")
  .regex(/[\W_]/, "Include at least one symbol (e.g. !@#$%).");

export const loginFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address (e.g. aisyah@example.com)."),
  password: z.string().min(1, "Enter your password to sign in."),
});

export const registerFormSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name (at least 2 characters)."),
    email: z.string().trim().email("Enter a valid email address."),
    password: strongPasswordSchema,
    confirmPassword: z.string(),
    role: z.enum(["user", "provider"]),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match. Re-enter the same password.",
  });

export const bookingFormSchema = z.object({
  service_name: z.string().trim().min(2, "Select a service to book."),
  quoted_price: z.coerce.number().min(0, "Enter a valid RM amount."),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a service date."),
  scheduled_slot: z.string().min(1, "Select an available 2-hour time slot."),
  service_address: z
    .string()
    .trim()
    .min(5, "Enter the full unit/street address where the provider should arrive."),
  notes: z.string().max(1000).optional(),
});

export const getPasswordStrength = (password: string) => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[\W_]/.test(password)) score += 1;

  const labels = ["Too short", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] };
};
