import { z } from "zod";

export const createEntrySchema = z.object({
  serviceId: z.string().min(1, "Select a service"),
  formName: z.string().trim().optional().or(z.literal("")),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  paymentMethod: z.enum(["cash", "upi"], { message: "Select a payment method" }),
});
export type CreateEntryInput = z.infer<typeof createEntrySchema>;
