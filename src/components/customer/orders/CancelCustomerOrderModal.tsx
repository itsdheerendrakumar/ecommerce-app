"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  cancelCustomerOrderApi,
  type ICustomerOrder,
} from "@/lib/client-api/order";
import { formatInrAmount } from "@/lib/order-status-ui";
import { queryKeys } from "@/constants/query-key";
import { CancelOrderDialog } from "@/components/orders/CancelOrderDialog";
import { toast } from "sonner";

const CUSTOMER_PRESET_CANCEL_REASONS = [
  "Ordered by mistake",
  "Changed my mind",
  "Need to change shipping address",
  "Found a better alternative",
  "Delivery taking longer than expected",
];

interface CancelCustomerOrderModalProps {
  order: ICustomerOrder | null;
  isOpen: boolean;
  onClose: () => void;
}

export function CancelCustomerOrderModal({
  order,
  isOpen,
  onClose,
}: CancelCustomerOrderModalProps) {
  const queryClient = useQueryClient();

  const cancelMutation = useMutation({
    mutationFn: ({
      orderId,
      cancelReason,
    }: {
      orderId: string;
      cancelReason: string;
    }) => cancelCustomerOrderApi(orderId, cancelReason),
    onSuccess: (res) => {
      const updated = res?.data?.data;
      if (updated?.refund_status === "failed") {
        toast.warning(res.message);
      } else {
        toast.success(res.message || "Order cancelled successfully");
      }

      queryClient.invalidateQueries({ queryKey: [queryKeys.customerOrders] });
      queryClient.invalidateQueries({ queryKey: [queryKeys.adminOrders] });
      queryClient.invalidateQueries({ queryKey: [queryKeys.adminOverview] });
      queryClient.invalidateQueries({ queryKey: [queryKeys.notifications] });
      onClose();
    },
    onError: (err: unknown) => {
      const errObj = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const msg =
        errObj?.response?.data?.message ||
        errObj?.message ||
        "Unable to cancel this order";
      toast.error(msg);
    },
  });

  if (!order) return null;

  const isPaid = order.payment_status === "paid";

  return (
    <CancelOrderDialog
      orderNumber={order.order_number}
      isOpen={isOpen}
      isPending={cancelMutation.isPending}
      presetReasons={CUSTOMER_PRESET_CANCEL_REASONS}
      defaultReason={CUSTOMER_PRESET_CANCEL_REASONS[0]}
      noticeTitle={
        isPaid
          ? "Automatic Stripe Refund Included"
          : "Order Cancellation Notice"
      }
      noticeDescription={
        isPaid
          ? `Cancelling this order will automatically refund ${formatInrAmount(
              order.pricing.total_amount
            )} back to your original Stripe payment method. Bank settlement typically takes 5–7 business days.`
          : "Your payment has not been completed yet. Cancelling this order voids the checkout session with no charge."
      }
      submitLabel={isPaid ? "Cancel & Refund" : "Confirm Cancellation"}
      onClose={onClose}
      onConfirm={(cancelReason) =>
        cancelMutation.mutate({ orderId: order._id, cancelReason })
      }
    />
  );
}
