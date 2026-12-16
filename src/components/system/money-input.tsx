"use client";

import { cn } from "@/lib/utils";
import { tidyDollarsText } from "@/lib/money-input";
import { Input } from "@/components/ui/input";

/**
 * A dollar field: a fixed "$" in front, numbers lined up on the right, tidied to two decimals when the member leaves it.
 * It holds text; callers turn it into integer cents with parseDollarsToCents, so no float is ever stored.
 */
export function MoneyInput({
  value,
  onValueChange,
  className,
  ...rest
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "type" | "inputMode"> & { value: string; onValueChange: (text: string) => void }) {
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-ink-muted">$</span>
      <Input
        {...rest}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onBlur={(e) => { onValueChange(tidyDollarsText(e.target.value)); rest.onBlur?.(e); }}
        className={cn("pl-7 text-right tabular", className)}
      />
    </div>
  );
}
