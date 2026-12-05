import { cn } from "@/lib/utils";

export function getAuthInputClasses(hasError?: boolean, hasRightIcon?: boolean): string {
  return cn(
    "w-full h-11.5 pl-10 rounded-xl border bg-background text-sm text-foreground transition-all placeholder:text-muted-foreground/50 outline-none disabled:opacity-50",
    hasRightIcon ? "pr-11" : "pr-3.5",
    hasError
      ? "border-destructive focus:border-transparent focus:ring-2 focus:ring-destructive/60"
      : "border-border/80 hover:border-zinc-400 dark:hover:border-zinc-600 focus:border-transparent focus:ring-2 focus:ring-primary/70"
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
