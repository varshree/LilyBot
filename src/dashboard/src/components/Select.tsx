import { Select as BaseSelect } from "@base-ui/react/select";
import { CaretDownIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
}

interface SelectProps {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

export default function Select({
  options,
  onValueChange,
  className,
  placeholder,
  "aria-label": ariaLabel,
  ...props
}: SelectProps) {
  return (
    <BaseSelect.Root
      items={options}
      onValueChange={(value) => {
        if (value !== null) onValueChange?.(value as string);
      }}
      {...props}
    >
      <BaseSelect.Trigger
        aria-label={ariaLabel}
        className={cn(
          "group inline-flex min-h-10 min-w-0 cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-(--color-border) bg-(--color-surface) px-3 font-(family-name:--font-body) text-[0.95rem] font-medium text-(--color-text-primary)",
          "transition-colors hover:bg-(--btn-secondary-bg) data-popup-open:bg-(--btn-secondary-bg)",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--btn-primary-bg)",
          "data-disabled:cursor-not-allowed data-disabled:opacity-50",
          className,
        )}
      >
        <BaseSelect.Value className="flex min-w-0 items-center gap-2">
          {(value: string | null) => {
            const selected = options.find((o) => o.value === value);
            const icon = selected?.icon ?? options[0]?.icon;
            return (
              <>
                {icon && (
                  <span className="inline-flex shrink-0 text-(--color-primary)">
                    {icon}
                  </span>
                )}
                <span className="truncate">{selected?.label ?? value}</span>
              </>
            );
          }}
        </BaseSelect.Value>
        <BaseSelect.Icon className="inline-flex shrink-0 text-(--color-text-secondary)">
          <CaretDownIcon className="size-4 transition-transform group-data-popup-open:rotate-180 motion-reduce:transition-none" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>

      <BaseSelect.Portal>
        <BaseSelect.Positioner
          align="start"
          sideOffset={4}
          alignItemWithTrigger={false}
          className="z-50 outline-none"
        >
          <BaseSelect.Popup
            className={cn(
              "min-w-[max(var(--anchor-width),10rem)] max-w-[max(var(--anchor-width),18rem)] origin-(--transform-origin) rounded-xl border border-(--color-border) bg-(--color-surface) p-1 font-(family-name:--font-body) text-(--color-text-primary) shadow-[0_8px_24px_rgb(0_0_0/0.25)] outline-none",
              "transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
            )}
          >
            <BaseSelect.List className="flex max-h-(--available-height) flex-col gap-0.5 overflow-y-auto">
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[0.95rem] outline-none select-none data-highlighted:bg-(--btn-secondary-bg)"
                >
                  {option.icon}
                  <span className="min-w-0">
                    <BaseSelect.ItemText className="block">
                      {option.label}
                    </BaseSelect.ItemText>
                    {option.description && (
                      <span className="block text-xs leading-snug text-(--color-text-secondary)">
                        {option.description}
                      </span>
                    )}
                  </span>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
