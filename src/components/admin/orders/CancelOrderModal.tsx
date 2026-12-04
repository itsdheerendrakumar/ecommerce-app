"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  IAdminOrder,
  updateAdminOrderStatusApi,
} from "@/lib/client-api/admin/order";
import { formatInrAmount } from "@/lib/order-status-ui";
import { queryKeys } from "@/constants/query-key";
import { CancelOrderDialog } from "@/components/orders/CancelOrderDialog";
import { toast } from "sonner";

const ADMIN_PRESET_CANCEL_REASONS = [
  "Cancelled by customer request",
  "Out of stock / inventory unavailable",
  "Customer unreachable or refused delivery",
  "Duplicate order placed",
  "Incorrect shipping address or details",
];

interface CancelOrderModalProps {
  order: IAdminOrder | null;
  isOpen: boolean;
  onClose: () => void;
}

export function CancelOrderModal({
  order,
  isOpen,
  onClose,
}: CancelOrderModalProps) {
  const queryClient = useQueryClient();

  const cancelMutation = useMutation({
    mutationFn: ({
      orderId,
      cancelReason,
    }: {
      orderId: string;
      cancelReason: string;
    }) => updateAdminOrderStatusApi(orderId, "cancelled", cancelReason),
    onSuccess: (res, variables) => {
      const updatedOrder = res?.data?.data;
      if (updatedOrder?.refund_status === "failed") {
        toast.warning(
          "Order cancelled, but automatic Stripe refund failed. Retry from Order Details."
        );
      } else if (updatedOrder?.refund_status === "succeeded") {
        toast.success("Order cancelled and full Stripe refund issued");
      } else if (updatedOrder?.refund_status === "pending") {
        toast.success("Order cancelled and Stripe refund initiated");
      } else {
        toast.success("Order cancelled successfully");
      }

      queryClient.invalidateQueries({ queryKey: [queryKeys.adminOrders] });
      queryClient.invalidateQueries({ queryKey: [queryKeys.adminOverview] });
      queryClient.invalidateQueries({
        queryKey: [queryKeys.adminOrderDetail, variables.orderId],
      });
      queryClient.invalidateQueries({ queryKey: [queryKeys.deliveryOrders] });
      queryClient.invalidateQueries({ queryKey: [queryKeys.deliveryStats] });
      queryClient.invalidateQueries({ queryKey: [queryKeys.customerOrders] });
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
        "Failed to cancel order";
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
      presetReasons={ADMIN_PRESET_CANCEL_REASONS}
      defaultReason={ADMIN_PRESET_CANCEL_REASONS[0]}
      noticeTitle="This action is irreversible once confirmed."
      noticeDescription={
        isPaid
          ? `Inventory stock will be restored automatically and a full Stripe refund of ${formatInrAmount(
              order.pricing.total_amount
            )} will be issued to the customer's original payment method.`
          : "The pending Stripe PaymentIntent will be canceled immediately so the customer cannot complete checkout for this order."
      }
      onClose={onClose}
      onConfirm={(cancelReason) =>
        cancelMutation.mutate({ orderId: order._id, cancelReason })
      }
    />
  );
}
