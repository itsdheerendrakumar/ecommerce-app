"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const emptySubscribe = () => () => {};

function parseIsoDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return undefined;
  }

  return date;
}

export interface DatePickerProps {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  hasError?: boolean;
  /** Minimum required age in years; caps latest selectable date and sets initial calendar month. */
  minAgeYears?: number;
  startYear?: number;
  className?: string;
  placeholderClassName?: string;
  iconClassName?: string;
}

/**
 * Reusable shadcn Date Picker storing and emitting ISO YYYY-MM-DD strings.
 */
export function DatePicker({
  id,
  value,
  onChange,
  onBlur,
  placeholder = "Enter DOB",
  disabled = false,
  hasError = false,
  minAgeYears,
  startYear = 1920,
  className,
  placeholderClassName,
  iconClassName,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const startMonth = useMemo(() => new Date(startYear, 0, 1), [startYear]);
  const maxDate = useMemo(() => {
    if (!mounted || !minAgeYears) return undefined;
    const today = new Date();
    return new Date(
      today.getFullYear() - minAgeYears,
      today.getMonth(),
      today.getDate()
    );
  }, [mounted, minAgeYears]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      onBlur?.();
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-invalid={hasError || undefined}
            className={cn(
              "w-full justify-start text-left font-normal bg-background hover:bg-background dark:bg-background dark:hover:bg-background aria-expanded:bg-background",
              className
            )}
          />
        }
      >
        <CalendarIcon
          className={cn("size-4 shrink-0 text-muted-foreground", iconClassName)}
        />
        {selectedDate ? (
          <span className="truncate text-foreground">
            {format(selectedDate, "dd MMM yyyy")}
          </span>
        ) : (
          <span
            className={cn(
              "truncate text-muted-foreground/60",
              placeholderClassName
            )}
          >
            {placeholder}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto max-w-[calc(100vw-2rem)] overflow-x-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            if (!date) return;
            onChange(format(date, "yyyy-MM-dd"));
            setOpen(false);
          }}
          defaultMonth={selectedDate ?? maxDate}
          captionLayout="dropdown"
          reverseYears
          startMonth={startMonth}
          endMonth={maxDate}
          disabled={maxDate ? { after: maxDate } : undefined}
        />
      </PopoverContent>
    </Popover>
  );
}
