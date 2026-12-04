import { z } from "zod";

export const cancelCustomerOrderSchema = z.object({
  cancel_reason: z
    .string()
    .trim()
    .min(3, "Please provide a reason for cancelling (at least 3 characters)")
    .max(500, "Cancellation reason cannot exceed 500 characters"),
});

export type CancelCustomerOrderInput = z.infer<typeof cancelCustomerOrderSchema>;
