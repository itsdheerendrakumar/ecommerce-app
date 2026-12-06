export const PAYMENT_STATUS_BADGE_MAP: Record<
  string,
  { label: string; badgeClass: string }
> = {
  paid: {
    label: "PAID",
    badgeClass: "bg-success-soft text-success border border-success-border/60",
  },
  pending: {
    label: "PENDING",
    badgeClass: "bg-warning-soft text-warning border border-warning-border/60",
  },
  failed: {
    label: "FAILED",
    badgeClass:
      "bg-destructive-soft text-destructive border border-destructive-border/60",
  },
  refund_pending: {
    label: "REFUND PENDING",
    badgeClass: "bg-info-soft text-info border border-info-border/60",
  },
  refunded: {
    label: "REFUNDED",
    badgeClass: "bg-treatment-panel text-primary border border-mint",
  },
  partially_refunded: {
    label: "PARTIALLY REFUNDED",
    badgeClass: "bg-dispatch-soft text-dispatch border border-dispatch-border",
  },
  cancelled: {
    label: "VOIDED",
    badgeClass: "bg-muted text-muted-foreground border border-border",
  },
};

export const REFUND_STATUS_BADGE_MAP: Record<
  string,
  { label: string; badgeClass: string }
> = {
  none: {
    label: "No Refund",
    badgeClass: "bg-muted text-muted-foreground",
  },
  pending: {
    label: "Refund Processing",
    badgeClass: "bg-info-soft text-info border border-info-border",
  },
  succeeded: {
    label: "Refund Completed",
    badgeClass: "bg-success-soft text-success border border-success-border",
  },
  failed: {
    label: "Refund Failed",
    badgeClass:
      "bg-destructive-soft text-destructive border border-destructive-border",
  },
};

export function getPaymentBadgeConfig(status: string) {
  return (
    PAYMENT_STATUS_BADGE_MAP[status] || {
      label: status.replace(/_/g, " ").toUpperCase(),
      badgeClass: "bg-muted text-muted-foreground",
    }
  );
}

export function getRefundBadgeConfig(status?: string) {
  return (
    REFUND_STATUS_BADGE_MAP[status || "none"] || REFUND_STATUS_BADGE_MAP.none
  );
}

export function formatInrAmount(amount: number): string {
  const safe = Number(amount || 0);
  return `₹${safe.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
