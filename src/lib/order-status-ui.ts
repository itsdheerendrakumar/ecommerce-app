export const PAYMENT_STATUS_BADGE_MAP: Record<
  string,
  { label: string; badgeClass: string }
> = {
  paid: {
    label: "PAID",
    badgeClass:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400",
  },
  pending: {
    label: "PENDING",
    badgeClass:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400",
  },
  failed: {
    label: "FAILED",
    badgeClass: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-400",
  },
  refund_pending: {
    label: "REFUND PENDING",
    badgeClass:
      "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-400",
  },
  refunded: {
    label: "REFUNDED",
    badgeClass:
      "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400",
  },
  partially_refunded: {
    label: "PARTIALLY REFUNDED",
    badgeClass:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400",
  },
  cancelled: {
    label: "VOIDED",
    badgeClass:
      "bg-muted text-muted-foreground border border-border",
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
    badgeClass:
      "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-400 border border-sky-200 dark:border-sky-800/60",
  },
  succeeded: {
    label: "Refund Completed",
    badgeClass:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60",
  },
  failed: {
    label: "Refund Failed",
    badgeClass:
      "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-400 border border-red-200 dark:border-red-800/60",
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
