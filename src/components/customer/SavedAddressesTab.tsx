"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/hooks/useMe";
import { queryKeys } from "@/constants/query-key";
import {
  createCustomerAddressApi,
  deleteCustomerAddressApi,
  getCustomerAddressesApi,
  updateCustomerAddressApi,
  type CustomerAddress,
  type CustomerAddressPayload,
  type GetCustomerAddressesResponse,
} from "@/lib/client-api/address";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ADDRESS_TYPE_META, AddressForm } from "@/components/customer/AddressForm";
import { cn } from "@/lib/utils";

function getErrMsg(error: unknown, fallback: string) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return err?.response?.data?.message || err?.message || fallback;
}

export function SavedAddressesTab() {
  const queryClient = useQueryClient();
  const { user } = useMe();
  const queryKey = [queryKeys.customerAddresses, user?._id] as const;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [defaultingId, setDefaultingId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: getCustomerAddressesApi,
    enabled: Boolean(user?._id),
  });

  const addresses: CustomerAddress[] = data?.data?.data ?? [];

  const syncCache = (nextAddresses?: CustomerAddress[]) => {
    if (!nextAddresses) return;
    queryClient.setQueryData<GetCustomerAddressesResponse>(queryKey, {
      message: "Saved addresses retrieved successfully",
      data: { data: nextAddresses },
    });
  };

  const createMutation = useMutation({
    mutationFn: createCustomerAddressApi,
    onSuccess: (res) => {
      syncCache(res.data?.data?.addresses);
      queryClient.invalidateQueries({ queryKey });
      toast.success("Address saved");
      setIsModalOpen(false);
    },
    onError: (err) => toast.error(getErrMsg(err, "Failed to save address")),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      addressId,
      payload,
    }: {
      addressId: string;
      payload: Partial<CustomerAddressPayload>;
    }) => updateCustomerAddressApi(addressId, payload),
    onSuccess: (res) => {
      syncCache(res.data?.data?.addresses);
      queryClient.invalidateQueries({ queryKey });
      toast.success("Address updated");
      setIsModalOpen(false);
      setEditingAddress(null);
      setDefaultingId(null);
    },
    onError: (err) => {
      setDefaultingId(null);
      toast.error(getErrMsg(err, "Failed to update address"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCustomerAddressApi,
    onSuccess: (res) => {
      syncCache(res.data?.data?.addresses);
      queryClient.invalidateQueries({ queryKey });
      toast.success("Address removed");
      setDeletingId(null);
    },
    onError: (err) => {
      setDeletingId(null);
      toast.error(getErrMsg(err, "Failed to remove address"));
    },
  });

  const handleOpenAdd = () => {
    setEditingAddress(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (addr: CustomerAddress) => {
    setEditingAddress(addr);
    setIsModalOpen(true);
  };

  const handleSubmitModal = async (payload: CustomerAddressPayload) => {
    if (editingAddress) {
      await updateMutation.mutateAsync({
        addressId: editingAddress._id,
        payload,
      });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  return (
    <Card className="rounded-2xl border shadow-xs">
      <CardHeader className="border-b p-4 sm:p-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle className="text-lg">Saved Addresses</CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage your delivery addresses for faster checkout.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={handleOpenAdd}
          className="rounded-xl font-semibold gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Address
        </Button>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="text-center py-10 space-y-3">
            <p className="text-sm text-destructive font-medium">
              Failed to load saved addresses
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="rounded-xl"
            >
              Try Again
            </Button>
          </div>
        ) : addresses.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl border border-dashed bg-muted/10 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold">No saved addresses yet</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Add your home or office address so you don&apos;t have to enter it
              every time at checkout.
            </p>
            <Button
              type="button"
              onClick={handleOpenAdd}
              className="rounded-xl font-semibold gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Your First Address
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => {
              const typeMeta =
                ADDRESS_TYPE_META[addr.address_type] ?? ADDRESS_TYPE_META.home;
              const TypeIcon = typeMeta.icon;
              const isRemoving = deletingId === addr._id;
              const isMakingDefault = defaultingId === addr._id;

              return (
                <div
                  key={addr._id}
                  className={cn(
                    "rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all min-w-0",
                    addr.is_default
                      ? "border-primary/40 bg-primary/[0.02] ring-1 ring-primary/15"
                      : "bg-card"
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                        <TypeIcon className="w-3 h-3" />
                        {typeMeta.label}
                      </span>
                      {addr.is_default && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-success-soft text-success border border-success-border/60">
                          <CheckCircle2 className="w-3 h-3" /> Default
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {addr.recipient_name || user?.name}
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                        {addr.address_line_1}
                        {addr.address_line_2 ? `, ${addr.address_line_2}` : ""}
                        <br />
                        {addr.city}, {addr.state} - {addr.pin_code}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1.5">
                        <Phone className="w-3 h-3" />
                        {addr.phone || user?.phone}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEdit(addr)}
                        className="h-7 px-2.5 rounded-lg text-xs font-semibold"
                      >
                        <Pencil className="w-3 h-3 mr-1" /> Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isRemoving}
                        onClick={() => {
                          setDeletingId(addr._id);
                          deleteMutation.mutate(addr._id);
                        }}
                        className="h-7 px-2.5 rounded-lg text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        {isRemoving ? (
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3 mr-1" />
                        )}
                        Delete
                      </Button>
                    </div>

                    {!addr.is_default && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isMakingDefault}
                        onClick={() => {
                          setDefaultingId(addr._id);
                          updateMutation.mutate({
                            addressId: addr._id,
                            payload: { is_default: true },
                          });
                        }}
                        className="h-7 px-2.5 rounded-lg text-xs font-semibold text-primary hover:bg-primary/10"
                      >
                        {isMakingDefault ? (
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        ) : (
                          <Star className="w-3 h-3 mr-1" />
                        )}
                        Set Default
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => {
          setIsModalOpen(open);
          if (!open) setEditingAddress(null);
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto p-4 sm:p-6 rounded-2xl">
          <DialogHeader className="pr-8">
            <DialogTitle className="text-lg font-bold">
              {editingAddress ? "Edit Address" : "Add New Address"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {editingAddress
                ? "Update your saved shipping address details."
                : "Save a delivery address for faster checkout."}
            </DialogDescription>
          </DialogHeader>

          {isModalOpen && (
            <AddressForm
              key={editingAddress?._id ?? "new"}
              initialAddress={editingAddress}
              defaultName={user?.name || ""}
              defaultPhone={user?.phone || ""}
              forceDefault={
                editingAddress
                  ? editingAddress.is_default
                  : addresses.length === 0
              }
              isSubmitting={createMutation.isPending || updateMutation.isPending}
              submitLabel={editingAddress ? "Save Changes" : "Save Address"}
              onCancel={() => {
                setIsModalOpen(false);
                setEditingAddress(null);
              }}
              onSubmit={handleSubmitModal}
            />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
