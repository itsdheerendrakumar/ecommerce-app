import { z } from "zod";
import { checkoutAddressSchema } from "./checkout";

export const ADDRESS_TYPES = ["home", "work", "other"] as const;
export type AddressType = (typeof ADDRESS_TYPES)[number];

export const customerAddressSchema = checkoutAddressSchema.extend({
  address_type: z.enum(ADDRESS_TYPES).optional().default("home"),
  is_default: z.boolean().optional().default(false),
});

export const updateCustomerAddressSchema = checkoutAddressSchema
  .extend({
    address_type: z.enum(ADDRESS_TYPES),
    is_default: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

export type CustomerAddressInput = z.infer<typeof customerAddressSchema>;
export type UpdateCustomerAddressInput = z.infer<
  typeof updateCustomerAddressSchema
>;
