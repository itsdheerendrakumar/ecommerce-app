"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCustomerOrdersApi, ICustomerOrder } from "@/lib/client-api/order";
import {
  formatInrAmount,
  getPaymentBadgeConfig,
  getRefundBadgeConfig,
} from "@/lib/order-status-ui";
import { queryKeys } from "@/constants/query-key";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { CancelCustomerOrderModal } from "@/components/customer/orders/CancelCustomerOrderModal";
import {
  Clock,
  Package,
  Truck,
  CheckCircle2,
  PackageCheck,
  AlertCircle,
  RefreshCw,
  XCircle,
  RotateCcw,
  Ban,
  CreditCard,
  Info,
  ExternalLink,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";

const CUSTOMER_CANCELLABLE_STATUSES = ["pending", "confirmed", "processing"];

export default function CustomerOrdersClient() {
  const router = useRouter();
  const [cancelOrderTarget, setCancelOrderTarget] =
    useState<ICustomerOrder | null>(null);

  const {
    data: ordersResponse,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: [queryKeys.customerOrders],
    queryFn: getCustomerOrdersApi,
  });

  const orders: ICustomerOrder[] = ordersResponse?.data?.data || [];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4 text-amber-500" />;
      case "confirmed":
      case "processing":
        return <Package className="w-4 h-4 text-blue-500" />;
      case "shipped":
      case "out_for_delivery":
        return <Truck className="w-4 h-4 text-purple-500" />;
      case "delivered":
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case "cancelled":
        return <XCircle className="w-4 h-4 text-destructive" />;
      case "returned":
        return <RotateCcw className="w-4 h-4 text-orange-500" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getCancelledByLabel = (cancelledBy?: string) => {
    if (cancelledBy === "customer") return "you";
    if (cancelledBy === "admin") return "store admin";
    if (cancelledBy === "system") return "system";
    return "store";
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-16 min-w-0">
      <div className="border-b pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">My Orders</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Track and manage your order, delivery, and refund history.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="rounded-xl h-9 text-xs self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <Card key={i} className="rounded-2xl border p-5 space-y-4">
              <div className="flex justify-between items-center">
                <Skeleton className="h-6 w-48 rounded-lg" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <Skeleton className="h-16 w-full rounded-xl" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <div className="text-center py-14 sm:py-16 px-4 sm:px-8 bg-card rounded-3xl border border-destructive/20 space-y-3">
          <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
          <h3 className="font-bold text-lg">Failed to load orders</h3>
          <p className="text-sm text-muted-foreground">
            Please check your connection and try again.
          </p>
          <Button
            onClick={() => refetch()}
            variant="outline"
            className="rounded-xl mt-2"
          >
            Try Again
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 sm:py-20 px-4 sm:px-8 bg-card rounded-3xl border border-dashed space-y-4">
          <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <PackageCheck className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold">No orders found</h2>
          <p className="text-muted-foreground text-sm max-w-sm mx-auto">
            When you complete a purchase, your real-time tracking and delivery
            updates will appear here.
          </p>
          <Button
            onClick={() => router.push("/shop")}
            className="rounded-xl h-11 px-6 font-semibold"
          >
            Start Shopping
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const formattedDate = order.createdAt
              ? format(new Date(order.createdAt), "dd MMM yyyy, hh:mm a")
              : "Recent";
            const paymentBadge = getPaymentBadgeConfig(order.payment_status);
            const refundBadge = getRefundBadgeConfig(order.refund_status);
            const canCancel = CUSTOMER_CANCELLABLE_STATUSES.includes(
              order.order_status
            );
            const isInTransit =
              order.order_status === "shipped" ||
              order.order_status === "out_for_delivery";
            const hasRefundActivity =
              (order.refund_status && order.refund_status !== "none") ||
              (order.refunded_amount ?? 0) > 0 ||
              (order.payment?.refunds?.length ?? 0) > 0;
            const showCancelOrRefundCard =
              order.order_status === "cancelled" ||
              order.order_status === "returned" ||
              hasRefundActivity;

            return (
              <Card
                key={order._id}
                className="overflow-hidden rounded-2xl border shadow-xs"
              >
                <CardHeader className="bg-muted/30 border-b p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base font-bold text-foreground font-mono">
                          {order.order_number}
                        </CardTitle>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${paymentBadge.badgeClass}`}
                        >
                          {paymentBadge.label}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Placed on {formattedDate}
                        {order.payment?.card_details?.last4 && (
                          <span className="ml-2 font-medium capitalize">
                            • {order.payment.card_details.brand} ••••{" "}
                            {order.payment.card_details.last4}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center space-x-2 bg-card px-3.5 py-1.5 rounded-full border shadow-2xs text-xs">
                        {getStatusIcon(order.order_status)}
                        <span className="font-semibold capitalize text-foreground">
                          {order.order_status.replace(/_/g, " ")}
                        </span>
                      </div>

                      {canCancel && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setCancelOrderTarget(order)}
                          className="h-8 rounded-full px-3 text-xs font-semibold text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Ban className="w-3.5 h-3.5 mr-1.5" /> Cancel Order
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-4 sm:p-5 space-y-4">
                  {/* Items snapshot */}
                  <div className="divide-y divide-border/60">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 sm:gap-4 py-3 first:pt-0 last:pb-0"
                      >
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-12 h-12 sm:w-14 sm:h-14 object-cover rounded-xl border bg-muted shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl border bg-muted flex items-center justify-center shrink-0">
                            <Package className="w-6 h-6 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm truncate">
                            {item.name}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <p className="font-bold text-sm text-foreground shrink-0">
                          {formatInrAmount(item.total_price)}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Cancellation & Stripe Refund Info */}
                  {showCancelOrRefundCard && (
                    <div className="rounded-2xl border bg-muted/25 p-4 space-y-3 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          {order.order_status === "cancelled" ? (
                            <p className="font-bold text-destructive flex items-center gap-1.5">
                              <Ban className="w-3.5 h-3.5" />
                              Cancelled by {getCancelledByLabel(order.cancelled_by)}
                              {order.cancelled_at &&
                                ` on ${format(
                                  new Date(order.cancelled_at),
                                  "dd MMM yyyy, hh:mm a"
                                )}`}
                            </p>
                          ) : order.order_status === "returned" ? (
                            <p className="font-bold text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
                              <RotateCcw className="w-3.5 h-3.5" />
                              Order Returned
                            </p>
                          ) : (
                            <p className="font-bold text-foreground flex items-center gap-1.5">
                              <CreditCard className="w-3.5 h-3.5 text-primary" />
                              Refund Update
                            </p>
                          )}

                          {order.cancel_reason && (
                            <p className="text-muted-foreground">
                              Reason:{" "}
                              <span className="text-foreground font-medium">
                                {order.cancel_reason}
                              </span>
                            </p>
                          )}
                        </div>

                        {hasRefundActivity && (
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full self-start sm:self-auto ${refundBadge.badgeClass}`}
                          >
                            {refundBadge.label}
                          </span>
                        )}
                      </div>

                      {hasRefundActivity && (
                        <div className="pt-2 border-t border-border/60 space-y-2">
                          {order.refund_status === "succeeded" && (
                            <p className="text-emerald-700 dark:text-emerald-400 font-medium">
                              {formatInrAmount(
                                order.refunded_amount || order.pricing.total_amount
                              )}{" "}
                              refunded to your original Stripe payment method
                              {order.payment?.card_details?.last4
                                ? ` (${order.payment.card_details.brand?.toUpperCase()} •••• ${order.payment.card_details.last4})`
                                : ""}
                              . Banks typically reflect refunds in 5–7 business
                              days.
                            </p>
                          )}

                          {order.refund_status === "pending" && (
                            <p className="text-sky-700 dark:text-sky-400 font-medium">
                              Your Stripe refund has been initiated and is
                              awaiting settlement from your bank (typically 5–7
                              business days).
                            </p>
                          )}

                          {order.refund_status === "failed" && (
                            <p className="text-destructive font-medium">
                              Automatic refund encountered an issue. Our support
                              team has been alerted and will complete your refund
                              shortly.
                            </p>
                          )}

                          {order.payment?.refunds &&
                            order.payment.refunds.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {order.payment.refunds.map((refund) => (
                                  <span
                                    key={refund.stripe_refund_id}
                                    className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1 text-[11px] text-muted-foreground"
                                  >
                                    <span className="font-mono text-foreground font-semibold break-all">
                                      {refund.stripe_refund_id}
                                    </span>
                                    <span>•</span>
                                    <span className="font-semibold text-foreground">
                                      {formatInrAmount(refund.amount)}
                                    </span>
                                    <span className="capitalize">
                                      ({refund.status})
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  )}

                  {isInTransit && (
                    <div className="flex items-center gap-2 rounded-xl border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
                      <Info className="w-4 h-4 text-primary shrink-0" />
                      <span>
                        This order has already been dispatched and cannot be
                        cancelled online. You can refuse delivery at your
                        doorstep or contact support for a return & refund.
                      </span>
                    </div>
                  )}

                  {/* Destination & Total */}
                  <div className="mt-4 pt-4 border-t flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Delivery Destination
                      </p>
                      <p className="font-medium text-xs text-foreground mt-0.5">
                        {order.shipping_address.recipient_name} •{" "}
                        {order.shipping_address.address_line_1}
                        {order.shipping_address.address_line_2
                          ? `, ${order.shipping_address.address_line_2}`
                          : ""}
                        , {order.shipping_address.city},{" "}
                        {order.shipping_address.state} -{" "}
                        {order.shipping_address.pin_code}
                      </p>
                      {order.payment?.receipt_url && (
                        <a
                          href={order.payment.receipt_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline mt-1"
                        >
                          View Stripe Receipt{" "}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="sm:text-right">
                      <p className="text-xs text-muted-foreground">
                        Total Amount
                      </p>
                      <p className="text-xl font-black text-primary">
                        {formatInrAmount(order.pricing.total_amount)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {cancelOrderTarget && (
        <CancelCustomerOrderModal
          key={cancelOrderTarget._id}
          order={cancelOrderTarget}
          isOpen={!!cancelOrderTarget}
          onClose={() => setCancelOrderTarget(null)}
        />
      )}
    </div>
  );
}
