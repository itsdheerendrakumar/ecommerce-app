"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Elements } from "@stripe/react-stripe-js";
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  ArrowRight,
  Loader2,
  ShoppingBag,
  CreditCard,
  Edit3,
  Plus,
  Phone,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";

import { useAppStore } from "@/store/useAppStore";
import { useMe } from "@/hooks/useMe";
import { queryKeys } from "@/constants/query-key";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import getStripe from "@/lib/stripe-client";
import { StripePaymentForm } from "@/components/checkout/StripePaymentForm";
import { createPaymentIntentApi } from "@/lib/client-api/checkout";
import {
  createCustomerAddressApi,
  getCustomerAddressesApi,
  type CustomerAddress,
  type CustomerAddressPayload,
  type GetCustomerAddressesResponse,
} from "@/lib/client-api/address";
import {
  checkoutAddressSchema,
  type CheckoutAddressInput,
} from "@/lib/validations/checkout";
import { ADDRESS_TYPE_META, AddressForm } from "@/components/customer/AddressForm";
import { cn } from "@/lib/utils";

export default function CustomerCheckoutClient() {
  const { cart, clearCart } = useAppStore();
  const { user } = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();

  const addressQueryKey = [queryKeys.customerAddresses, user?._id] as const;

  const { data: addressesRes, isLoading: isAddressesLoading } = useQuery({
    queryKey: addressQueryKey,
    queryFn: getCustomerAddressesApi,
    enabled: Boolean(user?._id),
  });

  const savedAddresses: CustomerAddress[] = addressesRes?.data?.data ?? [];

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null
  );
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [lockedAddress, setLockedAddress] =
    useState<CheckoutAddressInput | null>(null);

  const [isInitializingPayment, setIsInitializingPayment] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState<
    string | null
  >(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const createAddressMutation = useMutation({
    mutationFn: createCustomerAddressApi,
    onSuccess: (res) => {
      const nextAddresses = res.data?.data?.addresses;
      if (nextAddresses) {
        queryClient.setQueryData<GetCustomerAddressesResponse>(addressQueryKey, {
          message: "Saved addresses retrieved successfully",
          data: { data: nextAddresses },
        });
      }
      queryClient.invalidateQueries({ queryKey: addressQueryKey });
    },
  });

  const selectedAddress =
    savedAddresses.find((a) => a._id === selectedAddressId) ??
    savedAddresses.find((a) => a.is_default) ??
    savedAddresses[0] ??
    null;

  const showNewForm =
    !isAddressesLoading && (isAddingNew || savedAddresses.length === 0);

  // Financial calculations
  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const shippingFee = subtotal >= 500 ? 0 : 50;
  const total = subtotal + shippingFee;

  const startPayment = async (shippingAddress: CheckoutAddressInput) => {
    if (cart.length === 0) {
      toast.error("Your cart is empty");
      return;
    }

    setIsInitializingPayment(true);
    try {
      const formattedItems = cart.map((item) => ({
        product_id: item.product._id || item.product.id,
        quantity: item.quantity,
      }));

      const res = await createPaymentIntentApi({
        items: formattedItems,
        shipping_address: shippingAddress,
      });

      const paymentData = res.data?.data;
      if (paymentData?.client_secret) {
        setLockedAddress(shippingAddress);
        setClientSecret(paymentData.client_secret);
        setConfirmedOrderNumber(paymentData.order_number);
      } else {
        toast.error("Failed to initialize payment gateway. Please try again.");
      }
    } catch (error: unknown) {
      const errObj = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      toast.error(
        errObj?.response?.data?.message ||
          errObj?.message ||
          "Failed to initiate payment"
      );
    } finally {
      setIsInitializingPayment(false);
    }
  };

  const handleProceedWithSelected = async () => {
    if (!selectedAddress) {
      toast.error("Please select or add a shipping address");
      return;
    }

    const candidate: CheckoutAddressInput = {
      recipient_name: (
        selectedAddress.recipient_name ||
        user?.name ||
        ""
      ).trim(),
      phone: (selectedAddress.phone || user?.phone || "").trim(),
      address_line_1: selectedAddress.address_line_1.trim(),
      address_line_2: selectedAddress.address_line_2?.trim() || undefined,
      city: selectedAddress.city.trim(),
      state: selectedAddress.state.trim(),
      pin_code: selectedAddress.pin_code.trim(),
    };

    const parsed = checkoutAddressSchema.safeParse(candidate);
    if (!parsed.success) {
      toast.error(
        parsed.error.issues[0]?.message ||
          "Selected address is incomplete. Please add a complete address."
      );
      setIsAddingNew(true);
      return;
    }

    await startPayment(parsed.data);
  };

  const handleSubmitNewAddress = async (
    payload: CustomerAddressPayload,
    saveToAccount: boolean
  ) => {
    if (saveToAccount) {
      try {
        const res = await createAddressMutation.mutateAsync({
          ...payload,
          is_default: savedAddresses.length === 0 || payload.is_default,
        });
        const createdId = res.data?.data?.address?._id;
        if (createdId) {
          setSelectedAddressId(createdId);
          setIsAddingNew(false);
        }
      } catch (error: unknown) {
        const errObj = error as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        toast.error(
          errObj?.response?.data?.message ||
            errObj?.message ||
            "Failed to save address"
        );
        return;
      }
    }

    await startPayment({
      recipient_name: payload.recipient_name,
      phone: payload.phone,
      address_line_1: payload.address_line_1,
      address_line_2: payload.address_line_2,
      city: payload.city,
      state: payload.state,
      pin_code: payload.pin_code,
    });
  };

  const handlePaymentSuccess = () => {
    clearCart();
    setIsSuccess(true);
  };

  if (isSuccess) {
    return (
      <div className="flex min-h-[65dvh] flex-col items-center justify-center p-4 sm:p-6 text-center w-full">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-md w-full bg-card border rounded-3xl p-6 sm:p-8 shadow-lg space-y-6"
        >
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-foreground">
              Payment Successful!
            </h1>
            <p className="text-sm text-muted-foreground">
              Your order has been confirmed and placed with the merchant.
            </p>
          </div>

          {confirmedOrderNumber && (
            <div className="p-4 rounded-2xl bg-muted/50 border text-center space-y-1">
              <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                Order Tracking Number
              </span>
              <p className="text-lg font-mono font-black text-primary">
                {confirmedOrderNumber}
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-2">
            <Button
              className="w-full h-12 rounded-xl font-bold shadow-md shadow-primary/20"
              onClick={() => router.push("/customer/orders")}
            >
              Track Order Status <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
            <Button
              variant="outline"
              className="w-full h-11 rounded-xl"
              onClick={() => router.push("/shop")}
            >
              Continue Shopping
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (cart.length === 0 && !clientSecret) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold">Your cart is empty</h2>
        <p className="text-sm text-muted-foreground max-w-sm">
          Looks like you haven&apos;t added anything to your cart yet.
        </p>
        <Button
          onClick={() => router.push("/shop")}
          className="rounded-xl h-11 px-6 font-semibold"
        >
          Explore Products
        </Button>
      </div>
    );
  }

  const isBusy = isInitializingPayment || createAddressMutation.isPending;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-16 min-w-0">
      <div className="border-b pb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Express Checkout
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Complete your delivery address and pay securely via Stripe.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Column: Address & Payment Gateway */}
        <div className="lg:col-span-7 space-y-6 min-w-0">
          <Card className="rounded-2xl border shadow-xs">
            <CardHeader className="border-b bg-muted/20 p-4 sm:p-6 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center">
                  <Truck className="w-4 h-4 mr-2 text-primary" /> 1. Shipping
                  Address
                </CardTitle>

                {clientSecret ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-primary"
                    onClick={() => setClientSecret(null)}
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1" /> Change Address
                  </Button>
                ) : (
                  savedAddresses.length > 0 &&
                  !isAddressesLoading && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      className="h-8 rounded-xl text-xs font-semibold"
                      onClick={() => setIsAddingNew((prev) => !prev)}
                    >
                      {isAddingNew ? (
                        <>
                          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Saved
                          Addresses
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 mr-1" /> Add New Address
                        </>
                      )}
                    </Button>
                  )
                )}
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 space-y-4">
              {clientSecret && lockedAddress ? (
                <div className="p-4 rounded-xl border bg-muted/20 space-y-1">
                  <p className="text-sm font-bold text-foreground">
                    {lockedAddress.recipient_name}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {lockedAddress.address_line_1}
                    {lockedAddress.address_line_2
                      ? `, ${lockedAddress.address_line_2}`
                      : ""}
                    , {lockedAddress.city}, {lockedAddress.state} -{" "}
                    {lockedAddress.pin_code}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 pt-0.5">
                    <Phone className="w-3 h-3" /> {lockedAddress.phone}
                  </p>
                </div>
              ) : isAddressesLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                </div>
              ) : showNewForm ? (
                <AddressForm
                  initialAddress={
                    savedAddresses.length === 0 && lockedAddress
                      ? {
                          _id: "",
                          address_type: "home",
                          is_default: true,
                          ...lockedAddress,
                        }
                      : null
                  }
                  defaultName={user?.name || ""}
                  defaultPhone={user?.phone || ""}
                  showSaveCheckbox={true}
                  showDefaultCheckbox={savedAddresses.length > 0}
                  forceDefault={savedAddresses.length === 0}
                  isSubmitting={isBusy}
                  submitLabel="Proceed to Payment"
                  onCancel={
                    savedAddresses.length > 0
                      ? () => setIsAddingNew(false)
                      : undefined
                  }
                  onSubmit={handleSubmitNewAddress}
                />
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    {savedAddresses.map((addr) => {
                      const isSelected = selectedAddress?._id === addr._id;
                      const typeMeta =
                        ADDRESS_TYPE_META[addr.address_type] ??
                        ADDRESS_TYPE_META.home;
                      const TypeIcon = typeMeta.icon;

                      return (
                        <button
                          key={addr._id}
                          type="button"
                          disabled={isBusy}
                          onClick={() => setSelectedAddressId(addr._id)}
                          className={cn(
                            "w-full text-left rounded-xl border p-4 transition-all flex items-start gap-3 cursor-pointer",
                            isSelected
                              ? "border-primary bg-primary/[0.03] ring-1 ring-primary/25"
                              : "bg-card hover:bg-muted/30"
                          )}
                        >
                          <div
                            className={cn(
                              "mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                              isSelected
                                ? "border-primary"
                                : "border-muted-foreground/40"
                            )}
                          >
                            {isSelected && (
                              <span className="w-2 h-2 rounded-full bg-primary" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-foreground">
                                {addr.recipient_name || user?.name}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                <TypeIcon className="w-2.5 h-2.5" />
                                {typeMeta.label}
                              </span>
                              {addr.is_default && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                  Default
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {addr.address_line_1}
                              {addr.address_line_2
                                ? `, ${addr.address_line_2}`
                                : ""}
                              , {addr.city}, {addr.state} - {addr.pin_code}
                            </p>

                            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                              <Phone className="w-3 h-3" />
                              {addr.phone || user?.phone}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <Button
                    type="button"
                    className="w-full h-11 rounded-xl font-bold"
                    disabled={isBusy}
                    onClick={handleProceedWithSelected}
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />{" "}
                        Setting Up Secure Payment...
                      </>
                    ) : (
                      <>
                        Proceed to Payment{" "}
                        <ArrowRight className="w-4 h-4 ml-1.5" />
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2. Payment Gateway Card (Stripe Elements) */}
          <AnimatePresence>
            {clientSecret && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
              >
                <Card className="rounded-2xl border shadow-sm ring-2 ring-primary/20">
                  <CardHeader className="border-b bg-muted/20 p-4 sm:p-6 pb-4">
                    <CardTitle className="text-base flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center">
                        <CreditCard className="w-4 h-4 mr-2 text-primary shrink-0" /> 2.
                        Complete Payment via Stripe
                      </span>
                      <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400 px-2.5 py-0.5 rounded-full">
                        Secure
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-5">
                    <Elements
                      stripe={getStripe()}
                      options={{
                        clientSecret,
                        appearance: {
                          theme: "stripe",
                          variables: {
                            colorPrimary: "#0f172a",
                            borderRadius: "12px",
                          },
                        },
                      }}
                    >
                      <StripePaymentForm
                        totalAmount={total}
                        orderNumber={confirmedOrderNumber || ""}
                        currency="inr"
                        onSuccess={handlePaymentSuccess}
                      />
                    </Elements>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Order Summary */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <Card className="rounded-2xl border shadow-xs lg:sticky lg:top-20">
            <CardHeader className="border-b bg-muted/20 p-4 sm:p-6 pb-4">
              <CardTitle className="text-base flex items-center justify-between">
                <span>Order Summary</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {cart.length} item{cart.length > 1 ? "s" : ""}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="divide-y max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <img
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="w-12 h-12 rounded-lg object-cover border bg-muted shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate">
                        {item.product.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="text-xs font-bold">
                      ₹
                      {(item.product.price * item.quantity).toLocaleString(
                        "en-IN"
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-3.5 space-y-2 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-semibold text-foreground">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-foreground">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600 font-bold">FREE</span>
                    ) : (
                      `₹${shippingFee.toLocaleString("en-IN")}`
                    )}
                  </span>
                </div>
                {shippingFee > 0 && (
                  <p className="text-[10px] text-muted-foreground">
                    Add ₹{(500 - subtotal).toLocaleString("en-IN")} more for
                    free delivery!
                  </p>
                )}
                <div className="border-t pt-2.5 flex justify-between font-black text-base text-foreground">
                  <span>Total Payable</span>
                  <span className="text-primary text-lg">
                    ₹{total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </CardContent>

            <CardFooter className="bg-muted/10 border-t p-4 flex items-center justify-center text-xs text-muted-foreground">
              <ShieldCheck className="w-4 h-4 mr-1.5 text-emerald-600" /> 100%
              Buyer Protection & Safe Delivery
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
