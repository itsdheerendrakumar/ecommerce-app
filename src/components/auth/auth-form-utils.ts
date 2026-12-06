import { cn } from "@/lib/utils";

export function getAuthInputClasses(hasError?: boolean, hasRightIcon?: boolean): string {
  return cn(
    "w-full h-11.5 pl-10 rounded-xl border bg-surface-base text-sm text-high transition-all placeholder:text-low outline-none disabled:opacity-50",
    hasRightIcon ? "pr-11" : "pr-3.5",
    hasError
      ? "border-destructive focus:border-transparent focus:ring-2 focus:ring-destructive/60"
      : "border-border hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-secondary/40"
  );
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  return (
    (error as { response?: { data?: { message?: string } } })?.response?.data
      ?.message ||
    (error as Error)?.message ||
    fallback
  );
}
