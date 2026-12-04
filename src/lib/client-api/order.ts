import instance from "./axios";

export interface ICustomerOrderItem {
  product_id: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  total_price: number;
}

export interface ICustomerOrderAddress {
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  pin_code: string;
}

export interface ICustomerOrderPricing {
  subtotal: number;
  shipping_fee: number;
  tax: number;
  discount: number;
  total_amount: number;
}

export interface ICustomerOrderRefund {
  stripe_refund_id: string;
  amount: number;
  currency: string;
  status: string;
  reason?: string;
  note?: string;
  created_at: string;
}

export interface ICustomerOrderPayment {
  status: string;
  amount_received: number;
  card_details?: {
    brand?: string;
    last4?: string;
    exp_month?: number;
    exp_year?: number;
  };
  receipt_url?: string;
  refunds: ICustomerOrderRefund[];
}

export interface ICustomerOrder {
  _id: string;
  order_number: string;
  user_id: string;
  customer_email: string;
  customer_phone?: string;
  items: ICustomerOrderItem[];
  shipping_address: ICustomerOrderAddress;
  pricing: ICustomerOrderPricing;
  currency: string;
  order_status:
    | "pending"
    | "confirmed"
    | "processing"
    | "shipped"
    | "out_for_delivery"
    | "delivered"
    | "cancelled"
    | "returned";
  payment_status:
    | "pending"
    | "paid"
    | "failed"
    | "refund_pending"
    | "refunded"
    | "partially_refunded"
    | "cancelled";
  payment_method: "stripe" | "cod";
  cancelled_at?: string;
  cancelled_by?: "customer" | "admin" | "system";
  cancel_reason?: string;
  refund_status?: "none" | "pending" | "succeeded" | "failed";
  refunded_amount?: number;
  refunded_at?: string;
  refund_failure_reason?: string;
  payment?: ICustomerOrderPayment | null;
  createdAt: string;
  updatedAt: string;
}

export interface GetCustomerOrdersResponse {
  message: string;
  data?: {
    data: ICustomerOrder[];
  };
}

export interface CancelCustomerOrderResponse {
  message: string;
  data?: {
    data: ICustomerOrder;
  };
}

export async function getCustomerOrdersApi(): Promise<GetCustomerOrdersResponse> {
  const response = await instance.get<GetCustomerOrdersResponse>("/customer/orders");
  return response.data;
}

export async function cancelCustomerOrderApi(
  orderId: string,
  cancel_reason: string
): Promise<CancelCustomerOrderResponse> {
  const response = await instance.post<CancelCustomerOrderResponse>(
    `/customer/orders/${orderId}/cancel`,
    { cancel_reason }
  );
  return response.data;
}
