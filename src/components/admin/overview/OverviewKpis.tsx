"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminOverviewData } from "@/types/admin-overview";
import {
  IndianRupee,
  ShoppingCart,
  Clock,
  Package,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Truck,
} from "lucide-react";
import { formatCurrency } from "./overview-utils";

interface OverviewKpisProps {
  data?: AdminOverviewData;
  isLoading: boolean;
}

function DeltaPill({ delta }: { delta: number | null }) {
  if (delta === null) {
    return (
      <span className="text-[11px] font-medium text-muted-foreground">
        Lifetime view
      </span>
    );
  }

  const isPositive = delta >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full border ${
        isPositive
          ? "bg-success-soft text-success border-success-border/60"
          : "bg-destructive-soft text-destructive border-destructive-border/60"
      }`}
    >
      {isPositive ? (
        <TrendingUp className="w-3 h-3" />
      ) : (
        <TrendingDown className="w-3 h-3" />
      )}
      {isPositive ? `+${delta}%` : `${delta}%`}
    </span>
  );
}

export function OverviewKpis({ data, isLoading }: OverviewKpisProps) {
  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <Card
            key={idx}
            className="rounded-2xl border border-surface-outline bg-surface-base"
          >
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-28" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-3.5 w-44" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const { kpis, catalogSummary, usersAndFleet } = data;
  const stockAlertsCount = catalogSummary.outOfStockCount + catalogSummary.lowStockCount;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Net Revenue */}
      <Card className="rounded-2xl border border-surface-outline bg-surface-base min-w-0">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-medium">
            Net Revenue
          </CardTitle>
          <div className="w-8 h-8 rounded-xl bg-success-soft text-success flex items-center justify-center">
            <IndianRupee className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <p className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
              {formatCurrency(kpis.netRevenue)}
            </p>
            <DeltaPill delta={kpis.revenueDeltaPercent} />
          </div>
          <p className="text-[11px] text-medium">
            Gross {formatCurrency(kpis.grossRevenue)} • Refunded{" "}
            {formatCurrency(kpis.refundedAmount)}
          </p>
        </CardContent>
      </Card>

      {/* 2. Orders & AOV */}
      <Card className="rounded-2xl border border-surface-outline bg-surface-base min-w-0">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-medium">
            Total Orders
          </CardTitle>
          <div className="w-8 h-8 rounded-xl bg-treatment-panel text-primary flex items-center justify-center">
            <ShoppingCart className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <p className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
              {kpis.totalOrders.toLocaleString("en-IN")}
            </p>
            <DeltaPill delta={kpis.ordersDeltaPercent} />
          </div>
          <p className="text-[11px] text-medium">
            Paid: <span className="font-semibold text-foreground">{kpis.paidOrders}</span> • AOV{" "}
            <span className="font-semibold text-foreground">
              {formatCurrency(kpis.averageOrderValue)}
            </span>
          </p>
        </CardContent>
      </Card>

      {/* 3. Live Fulfillment & Dispatch Queue */}
      <Card className="rounded-2xl border border-surface-outline bg-surface-base min-w-0">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-medium">
            Needs Fulfillment
          </CardTitle>
          <div className="w-8 h-8 rounded-xl bg-warning-soft text-warning flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <p className="text-2xl sm:text-3xl font-bold text-warning tracking-tight">
              {kpis.needsFulfillment}
            </p>
            {kpis.unassignedActive > 0 ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-destructive-soft text-destructive border border-destructive-border/60">
                <AlertTriangle className="w-3 h-3" /> {kpis.unassignedActive} unassigned
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-dispatch-soft text-dispatch border border-dispatch-border/60">
                <Truck className="w-3 h-3" /> {kpis.inTransitCount} in transit
              </span>
            )}
          </div>
          <p className="text-[11px] text-medium">
            In transit: <span className="font-semibold text-foreground">{kpis.inTransitCount}</span> •
            Delivered rate{" "}
            <span className="font-semibold text-foreground">{kpis.fulfillmentRate}%</span>
          </p>
        </CardContent>
      </Card>

      {/* 4. Published Catalog & Fleet */}
      <Card className="rounded-2xl border border-surface-outline bg-surface-base min-w-0">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-medium">
            Active Products
          </CardTitle>
          <div className="w-8 h-8 rounded-xl bg-info-soft text-info flex items-center justify-center">
            <Package className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <p className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
              {catalogSummary.publishedProducts}
            </p>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                stockAlertsCount > 0
                  ? "bg-warning-soft text-warning border-warning-border/60"
                  : "bg-success-soft text-success border-success-border/60"
              }`}
            >
              {stockAlertsCount > 0 ? `${stockAlertsCount} stock alerts` : "Stock healthy"}
            </span>
          </div>
          <p className="text-[11px] text-medium">
            Drafts: <span className="font-semibold text-foreground">{catalogSummary.draftProducts}</span> •
            Riders on-duty:{" "}
            <span className="font-semibold text-foreground">
              {usersAndFleet.onDutyRiders + usersAndFleet.inDeliveryRiders}/{usersAndFleet.totalRiders}
            </span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
