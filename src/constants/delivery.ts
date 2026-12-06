import type { OrderStatus } from "@/models/order.model";

export const DELIVERY_PAYOUT_PER_ORDER_INR = 50;

export type DutyStatus = "on-duty" | "in-delivery" | "off-duty";

export const DUTY_STATUS_CONFIG: Record<
  DutyStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  "on-duty": {
    label: "On Duty",
    dotClass: "bg-success",
    badgeClass: "bg-success-soft text-success border-success-border",
  },
  "in-delivery": {
    label: "In Delivery",
    dotClass: "bg-info",
    badgeClass: "bg-info-soft text-info border-info-border",
  },
  "off-duty": {
    label: "Off Duty",
    dotClass: "bg-disabled",
    badgeClass: "bg-muted text-muted-foreground border-border",
  },
};

export function getDutyStatusConfig(status?: string | null) {
  if (status === "on-duty" || status === "in-delivery" || status === "off-duty") {
    return DUTY_STATUS_CONFIG[status];
  }
  return DUTY_STATUS_CONFIG["off-duty"];
}

export const RIDER_NEXT_STATUS_LABELS: Partial<Record<OrderStatus, string>> = {
  shipped: "Ready for Pickup",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
};
