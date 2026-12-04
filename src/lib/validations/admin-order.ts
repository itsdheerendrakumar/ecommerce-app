import { z } from "zod";

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "processing",
    "shipped",
    "cancelled",
    "returned",
  ]),
  cancel_reason: z.string().trim().max(500).optional(),
});

export const assignDeliveryPartnerSchema = z.object({
  delivery_partner_id: z.string().trim().min(1, "Delivery partner ID is required"),
});

export const refundOrderSchema = z.object({
  amount: z.coerce
    .number()
    .positive("Refund amount must be greater than 0")
    .optional(),
  reason: z.string().trim().max(500).optional(),
  mark_returned: z.boolean().optional(),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type AssignDeliveryPartnerInput = z.infer<typeof assignDeliveryPartnerSchema>;
export type RefundOrderInput = z.infer<typeof refundOrderSchema>;
