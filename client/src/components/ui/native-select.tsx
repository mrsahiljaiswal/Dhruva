import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { forwardRef, useCallback, useLayoutEffect, useRef, useState, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string; disabled: boolean };

const valueSetter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;

/**
 * Drop-in replacement for a native single `<select>`. The real element stays in the DOM (visually hidden) so
 * labels, form libraries, FormData and tests keep working; the visible part is a styled menu that drives it.
 */
export const NativeSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, disabled, "aria-label": ariaLabel, ...props }, forwarded) => {
    const selectRef = useRef<HTMLSelectElement | null>(null);
    const [current, setCurrent] = useState<{ value: string; label: string }>({ value: "", label: "" });
    const [options, setOptions] = useState<Option[]>([]);

    const setRefs = useCallback(
      (node: HTMLSelectElement | null) => {
        selectRef.current = node;
        if (typeof forwarded === "function") forwarded(node);
        else if (forwarded) forwarded.current = node;
      },
      [forwarded],
    );

    useLayoutEffect(() => {
      const node = selectRef.current;
      if (!node) return;
      const selected = node.selectedOptions[0];
      const next = { value: node.value, label: selected?.text ?? "" };
      if (next.value !== current.value || next.label !== current.label) setCurrent(next);
    });

    function readOptions() {
      const node = selectRef.current;
      if (!node) return;
      setOptions(Array.from(node.options).map((option) => ({ value: option.value, label: option.text, disabled: option.disabled })));
    }

    function choose(value: string) {
      const node = selectRef.current;
      if (!node || !valueSetter) return;
      valueSetter.call(node, value);
      node.dispatchEvent(new Event("change", { bubbles: true }));
      setCurrent({ value, label: node.selectedOptions[0]?.text ?? "" });
    }

    const placeholder = current.value === "";

    return (
      <span className="relative block">
        <DropdownPrimitive.Root modal={false} onOpenChange={(open) => open && readOptions()}>
          <DropdownPrimitive.Trigger
            type="button"
            disabled={disabled}
            aria-label={ariaLabel ? `${ariaLabel}: ${current.label}` : undefined}
            className={cn(
              "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 text-left text-sm font-normal shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=open]:border-primary/50 data-[state=open]:ring-2 data-[state=open]:ring-primary/15",
              className,
              "bg-none pr-3",
            )}
          >
            <span className={cn("truncate", placeholder && "text-muted-foreground")}>{current.label || "\u00a0"}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-primary transition-transform [[data-state=open]>&]:rotate-180" aria-hidden />
          </DropdownPrimitive.Trigger>
          <DropdownPrimitive.Portal>
            <DropdownPrimitive.Content
              align="start"
              sideOffset={6}
              className="animate-pop z-50 max-h-72 min-w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-[0_20px_50px_-20px_hsl(var(--ink)/0.45)]"
            >
              {options.map((option) => {
                const active = option.value === current.value;
                return (
                  <DropdownPrimitive.Item
                    key={`${option.value}-${option.label}`}
                    disabled={option.disabled}
                    onSelect={() => choose(option.value)}
                    className={cn(
                      "relative flex cursor-pointer select-none items-center rounded-xl py-2.5 pl-9 pr-3 text-sm outline-none transition-colors focus:bg-primary/10 focus:text-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
                      active && "font-semibold text-primary",
                      option.value === "" && !active && "text-muted-foreground",
                    )}
                  >
                    {active ? <Check className="absolute left-3 h-4 w-4" aria-hidden /> : null}
                    {option.label}
                  </DropdownPrimitive.Item>
                );
              })}
            </DropdownPrimitive.Content>
          </DropdownPrimitive.Portal>
        </DropdownPrimitive.Root>
        <select
          ref={setRefs}
          {...props}
          aria-label={ariaLabel}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden
          className="absolute inset-0 -z-10 h-full w-full opacity-0"
        >
          {children}
        </select>
      </span>
    );
  },
);
NativeSelect.displayName = "NativeSelect";
