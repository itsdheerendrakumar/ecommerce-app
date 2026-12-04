"use client";

import { useState } from "react";
import { Briefcase, Home, Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ADDRESS_TYPES,
  customerAddressSchema,
  type AddressType,
} from "@/lib/validations/address";
import type {
  CustomerAddress,
  CustomerAddressPayload,
} from "@/lib/client-api/address";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const ADDRESS_TYPE_META: Record<
  AddressType,
  { label: string; icon: typeof Home }
> = {
  home: { label: "Home", icon: Home },
  work: { label: "Work", icon: Briefcase },
  other: { label: "Other", icon: MapPin },
};

interface AddressFormProps {
  initialAddress?: CustomerAddress | null;
  defaultName?: string;
  defaultPhone?: string;
  forceDefault?: boolean;
  showSaveCheckbox?: boolean;
  showDefaultCheckbox?: boolean;
  isSubmitting?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
  onSubmit: (
    payload: CustomerAddressPayload,
    saveToAccount: boolean
  ) => void | Promise<void>;
}

export function AddressForm({
  initialAddress,
  defaultName = "",
  defaultPhone = "",
  forceDefault = false,
  showSaveCheckbox = false,
  showDefaultCheckbox = true,
  isSubmitting = false,
  submitLabel = "Save Address",
  onCancel,
  onSubmit,
}: AddressFormProps) {
  const [form, setForm] = useState<CustomerAddressPayload>({
    recipient_name: initialAddress?.recipient_name || defaultName,
    phone: initialAddress?.phone || defaultPhone,
    address_line_1: initialAddress?.address_line_1 || "",
    address_line_2: initialAddress?.address_line_2 || "",
    city: initialAddress?.city || "",
    state: initialAddress?.state || "",
    pin_code: initialAddress?.pin_code || "",
    address_type: initialAddress?.address_type || "home",
    is_default: forceDefault || Boolean(initialAddress?.is_default),
  });
  const [saveToAccount, setSaveToAccount] = useState(true);

  const handleChange = <K extends keyof CustomerAddressPayload>(
    key: K,
    value: CustomerAddressPayload[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = customerAddressSchema.safeParse({
      ...form,
      address_line_2: form.address_line_2?.trim() || undefined,
      is_default: forceDefault ? true : form.is_default,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Invalid address details");
      return;
    }

    await onSubmit(parsed.data, saveToAccount);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Full Name *</Label>
          <Input
            placeholder="Recipient's Name"
            disabled={isSubmitting}
            value={form.recipient_name}
            onChange={(e) => handleChange("recipient_name", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Phone Number *</Label>
          <Input
            placeholder="10-digit mobile number"
            disabled={isSubmitting}
            value={form.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">
          House / Flat / Street Address *
        </Label>
        <Input
          placeholder="e.g. Flat 402, Building A, Main Road"
          disabled={isSubmitting}
          value={form.address_line_1}
          onChange={(e) => handleChange("address_line_1", e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">
          Landmark / Area (Optional)
        </Label>
        <Input
          placeholder="e.g. Near Metro Station"
          disabled={isSubmitting}
          value={form.address_line_2 || ""}
          onChange={(e) => handleChange("address_line_2", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">City *</Label>
          <Input
            placeholder="City"
            disabled={isSubmitting}
            value={form.city}
            onChange={(e) => handleChange("city", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">State *</Label>
          <Input
            placeholder="State"
            disabled={isSubmitting}
            value={form.state}
            onChange={(e) => handleChange("state", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">PIN Code *</Label>
          <Input
            placeholder="PIN"
            disabled={isSubmitting}
            value={form.pin_code}
            onChange={(e) => handleChange("pin_code", e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          {ADDRESS_TYPES.map((type) => {
            const { label, icon: Icon } = ADDRESS_TYPE_META[type];
            const active = form.address_type === type;
            return (
              <button
                key={type}
                type="button"
                disabled={isSubmitting}
                onClick={() => handleChange("address_type", type)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-card text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {(showSaveCheckbox || (showDefaultCheckbox && (!showSaveCheckbox || saveToAccount))) && (
        <div className="space-y-2 pt-2 border-t border-border/60">
          {showSaveCheckbox && (
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
              <Checkbox
                checked={saveToAccount}
                disabled={isSubmitting}
                onCheckedChange={(checked) => setSaveToAccount(Boolean(checked))}
              />
              <span>Save this address for future orders</span>
            </label>
          )}

          {showDefaultCheckbox && (!showSaveCheckbox || saveToAccount) && (
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
              <Checkbox
                checked={forceDefault ? true : form.is_default}
                disabled={isSubmitting || forceDefault}
                onCheckedChange={(checked) =>
                  handleChange("is_default", Boolean(checked))
                }
              />
              <span className={forceDefault ? "text-muted-foreground" : ""}>
                {forceDefault
                  ? "Default shipping address"
                  : "Set as default shipping address"}
              </span>
            </label>
          )}
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-xl w-full sm:w-auto"
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={isSubmitting}
          className={cn("rounded-xl font-bold w-full sm:w-auto", !onCancel && "sm:w-full h-11")}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}
