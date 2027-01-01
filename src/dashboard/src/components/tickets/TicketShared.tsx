import type { ReactNode } from "react";
import Button from "../button/Button";
import { CaretDownIcon } from "@phosphor-icons/react";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import Select from "@/components/Select";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { useTicketSave } from "@/hooks/useTickets";
import type { Option } from "@/hooks/types";

export const Row = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="grid gap-2">
    <Label>{label}</Label>
    {children}
  </div>
);

export function Pick({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: (Option & { description?: string })[];
  placeholder: string;
}) {
  return (
    <Select
      className="w-full"
      aria-label={placeholder}
      placeholder={placeholder}
      value={value}
      onValueChange={onChange}
      options={options.map((o) => ({
        value: o.id,
        label: o.name,
        description: o.description,
      }))}
    />
  );
}

export function RolePicker({
  value,
  onChange,
  roles,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  roles: Option[];
}) {
  const names = roles.filter((r) => value.includes(r.id)).map((r) => r.name);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-(--color-border) bg-(--color-surface) px-3 text-left text-[0.95rem] font-medium hover:bg-(--btn-secondary-bg) focus-visible:outline-2 focus-visible:outline-(--btn-primary-bg)">
        <span className="truncate">{names.join(", ") || "Select roles"}</span>
        <CaretDownIcon className="size-4 shrink-0 text-(--color-text-secondary)" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-64 overflow-y-auto">
        {roles.map((r) => (
          <DropdownMenuCheckboxItem
            key={r.id}
            checked={value.includes(r.id)}
            disabled={!value.includes(r.id) && value.length >= 25}
            onCheckedChange={(on) =>
              onChange(
                on ? [...value, r.id] : value.filter((id) => id !== r.id),
              )
            }
          >
            {r.name}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Status({ save }: { save: ReturnType<typeof useTicketSave> }) {
  if (save.error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {save.error.message}
      </p>
    );
  if (save.data?.warning)
    return <p className="text-sm text-muted-foreground">{save.data.warning}</p>;
  return save.isSuccess ? (
    <p className="text-sm text-muted-foreground">Saved</p>
  ) : null;
}

export function IconAction({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-(--color-text-secondary) transition-colors hover:bg-(--btn-secondary-bg) hover:text-(--color-text-primary) focus-visible:outline-2 focus-visible:outline-(--btn-primary-bg) disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-[18px]"
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function SideSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 data-[side=right]:w-full sm:max-w-2xl data-[side=right]:sm:max-w-2xl">
        <SheetHeader className="border-b border-(--color-border) px-6 py-4">
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export function ConfirmDelete({
  name,
  onCancel,
  onConfirm,
}: {
  name: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={name !== null} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {name}?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Members will no longer be able to open tickets from this section.
        </p>
        <div className="flex justify-end gap-2">
          <Button
            shape="rounded"
            variant="secondary"
            size="sm"
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            shape="rounded"
            colorStyle="simple"
            size="sm"
            onClick={onConfirm}
          >
            Delete section
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export const card =
  "rounded-2xl border border-(--color-border) bg-(--color-surface) p-5";

/** Shows Discord custom emoji (<:name:id>) as images instead of raw text. */
export const DiscordText = ({ text }: { text: string }) => (
  <>
    {text.split(/(<a?:\w+:\d+>)/).map((part, i) => {
      const m = part.match(/^<(a?):(\w+):(\d+)>$/);
      return m ? (
        <img
          key={i}
          alt={m[2]}
          src={`https://cdn.discordapp.com/emojis/${m[3]}.${m[1] ? "gif" : "png"}`}
          className="inline-block size-5 rounded p-px align-text-bottom bg-[color:light-dark(var(--color-text-primary),transparent)]"
        />
      ) : (
        part
      );
    })}
  </>
);

export const FormSkeleton = ({ rows = 4 }: { rows?: number }) => (
  <div className="grid gap-4" role="status" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="grid gap-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    ))}
  </div>
);
