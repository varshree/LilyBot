import { CaretDownIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function FilterColumn({
  label,
  active,
  children,
}: {
  label: string;
  active: string | null;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`Filter by ${label.toLowerCase()}`}
        className={`flex max-w-full cursor-pointer items-center gap-1.5 justify-self-start rounded-md py-1 focus-visible:outline-2 focus-visible:outline-(--btn-primary-bg) ${active ? "text-(--color-primary)" : "hover:text-(--color-primary)"}`}
      >
        <span className="truncate">
          {active ? `${label}: ${active}` : label}
        </span>
        <CaretDownIcon className="size-3 shrink-0" weight="fill" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 bg-(--color-surface) p-2">
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}

export function FilterOptions({
  options,
  value,
  onSelect,
}: {
  options: { value: string | null; label: string; icon?: ReactNode }[];
  value: string | null;
  onSelect: (value: string | null) => void;
}) {
  return (
    <div className="grid max-h-64 overflow-y-auto">
      {options.map((option) => (
        <button
          key={option.value ?? "all"}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onSelect(option.value)}
          className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm font-normal hover:bg-(--color-accent-light) aria-pressed:bg-(--color-accent-light) aria-pressed:font-medium"
        >
          {option.icon}
          <span className="truncate">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
