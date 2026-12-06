import type { OrderStatus } from "@/models/order.model";
import { DUTY_STATUS_CONFIG } from "@/constants/delivery";

export function formatCurrency(amount: number): string {
  const safeAmount = Number(amount || 0);
  const formatted = safeAmount.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(safeAmount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `₹${formatted}`;
}

export function formatCompactCurrency(amount: number): string {
  const val = Number(amount || 0);

  if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
  return `₹${Math.round(val)}`;
}

export const ORDER_STATUS_STYLE_MAP: Record<
  OrderStatus,
  { label: string; badgeClass: string; chartColor: string }
> = {
  pending: {
    label: "Pending",
    badgeClass: "bg-warning-soft text-warning border-warning-border",
    chartColor: "#b45309",
  },
  confirmed: {
    label: "Confirmed",
    badgeClass: "bg-info-soft text-info border-info-border",
    chartColor: "#0069a4",
  },
  processing: {
    label: "Processing",
    badgeClass: "bg-treatment-panel text-primary border-mint",
    chartColor: "#095458",
  },
  shipped: {
    label: "Shipped",
    badgeClass: "bg-dispatch-soft text-dispatch border-dispatch-border",
    chartColor: "#0b383e",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    badgeClass: "bg-info-soft text-info border-info-border",
    chartColor: "#72c2dc",
  },
  delivered: {
    label: "Delivered",
    badgeClass: "bg-success-soft text-success border-success-border",
    chartColor: "#008329",
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "bg-destructive-soft text-destructive border-destructive-border",
    chartColor: "#d92d20",
  },
  returned: {
    label: "Returned",
    badgeClass: "bg-warning-soft text-warning border-warning-border",
    chartColor: "#d97706",
  },
};

export const DUTY_STATUS_STYLE_MAP = DUTY_STATUS_CONFIG;
