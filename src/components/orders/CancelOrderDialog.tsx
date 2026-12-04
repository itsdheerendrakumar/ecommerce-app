"use client";

import { useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AlertTriangle, Ban, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface CancelOrderDialogProps {
  orderNumber: string;
  isOpen: boolean;
  isPending: boolean;
  presetReasons: string[];
  defaultReason: string;
  noticeTitle: string;
  noticeDescription: ReactNode;
  submitLabel?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function CancelOrderDialog({
  orderNumber,
  isOpen,
  isPending,
  presetReasons,
  defaultReason,
  noticeTitle,
  noticeDescription,
  submitLabel = "Confirm Cancellation",
  onClose,
  onConfirm,
}: CancelOrderDialogProps) {
  const [reason, setReason] = useState(defaultReason);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      toast.error("Please enter a cancellation reason (at least 3 characters)");
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isPending) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto p-0 rounded-2xl sm:rounded-3xl gap-0 border">
        <DialogHeader className="p-4 sm:p-6 pb-4 pr-10 border-b bg-destructive/5">
          <DialogTitle className="text-lg font-bold flex items-center gap-2 text-destructive">
            <Ban className="w-5 h-5" /> Cancel Order
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Confirm cancellation for Order{" "}
            <span className="font-mono font-bold text-foreground">
              #{orderNumber}
            </span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <p className="font-semibold">{noticeTitle}</p>
              <p className="text-[11px] opacity-90 leading-relaxed">
                {noticeDescription}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Quick Reasons
            </Label>
            <div className="flex flex-wrap gap-2">
              {presetReasons.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isPending}
                  onClick={() => setReason(preset)}
                  className={`text-[11px] px-3 py-1.5 rounded-full border font-medium transition-colors ${
                    reason === preset
                      ? "bg-destructive/10 text-destructive border-destructive/40"
                      : "bg-muted/50 text-muted-foreground border-border hover:bg-muted"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="cancel-reason-input"
                className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Cancellation Reason
              </Label>
              <span className="text-[11px] text-muted-foreground font-mono">
                {reason.length}/500
              </span>
            </div>
            <textarea
              id="cancel-reason-input"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter detailed reason for cancellation..."
              className="w-full rounded-2xl border border-input bg-background px-3.5 py-2.5 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/30 resize-none"
              disabled={isPending}
              required
            />
          </div>

          <div className="pt-2 border-t flex flex-col-reverse sm:flex-row justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl h-10 px-4 text-xs font-semibold"
              onClick={onClose}
              disabled={isPending}
            >
              Keep Order
            </Button>
            <Button
              type="submit"
              variant="destructive"
              className="rounded-xl h-10 px-5 text-xs font-bold shadow-md shadow-destructive/20"
              disabled={isPending || reason.trim().length < 3}
            >
              {isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />{" "}
                  Cancelling...
                </>
              ) : (
                <>
                  <Ban className="w-3.5 h-3.5 mr-1.5" /> {submitLabel}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
