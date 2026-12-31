import { useState } from "react";
import { Menu } from "@base-ui/react/menu";
import {
  ChatCenteredIcon,
  CheckCircleIcon,
  DotsThreeIcon,
  GavelIcon,
  InfoIcon,
  PencilSimpleIcon,
  TrashIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useQuotaMutations } from "@/hooks/useQuotas";
import { PERIODS, type Quota } from "@/hooks/types";
import QuotaFormModal, { MODAL, MODAL_TITLE } from "./QuotaFormModal";

const MENU_ITEM =
  "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm outline-none select-none data-highlighted:bg-(--color-accent-light) [&>svg]:size-4";

export function QuotaRoleIcon({
  url,
  className = "size-12",
}: {
  url: string | null;
  className?: string;
}) {
  return url ? (
    <img src={url} alt="" className={`shrink-0 object-contain ${className}`} />
  ) : (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-lg bg-(--color-accent-light) text-2xl font-bold text-(--color-primary) ${className}`}
    >
      ?
    </span>
  );
}

export function QuotaFields({ quota }: { quota: Quota }) {
  const rows = [
    { label: "Messages", value: quota.min_msg, icon: ChatCenteredIcon },
    { label: "Mod Stats", value: quota.min_ms, icon: GavelIcon },
    {
      label: "On pass",
      value: quota.on_quota_passed || "Not set",
      icon: CheckCircleIcon,
    },
    {
      label: "On fail",
      value: quota.on_quota_failed || "Not set",
      icon: XCircleIcon,
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {rows.map(({ label, value, icon: Icon }) => (
        <div key={label} className="flex min-w-0 items-center gap-2.5">
          <Icon
            aria-hidden
            className="size-5 shrink-0 text-(--color-primary)"
          />
          <div className="min-w-0">
            <dt className="text-xs text-(--color-text-secondary)">{label}</dt>
            <dd className="truncate font-semibold">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function QuotaBadges({ quota }: { quota: Quota }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge className="rounded-full bg-(--color-accent-light) text-(--color-text-primary)">
        {quota.check_by ? PERIODS[quota.check_by] : "No schedule"}
      </Badge>
      <Badge
        className={`rounded-full ${
          quota.active
            ? "bg-emerald-500/15 text-emerald-600"
            : "bg-red-500/15 text-red-500"
        }`}
      >
        {quota.active ? "Active" : "Inactive"}
      </Badge>
    </div>
  );
}

export default function QuotaCard({
  guildId,
  quota,
}: {
  guildId: string;
  quota: Quota;
}) {
  const [modal, setModal] = useState<"info" | "edit" | "delete" | null>(null);
  const { remove } = useQuotaMutations(guildId);
  const close = () => {
    remove.reset();
    setModal(null);
  };
  const name = quota.role.name;
  // 640px matches Tailwind's sm breakpoint
  const side = window.matchMedia("(min-width: 640px)").matches
    ? "right"
    : "bottom";

  return (
    <Card className="gap-4 rounded-3xl p-5 shadow-none">
      <div className="flex items-start justify-between gap-3">
        <QuotaRoleIcon
          url={quota.role.icon_url}
          className="size-14 rounded-full"
        />
        <Menu.Root>
          <Menu.Trigger
            render={
              <Button
                variant="secondary"
                size="sm"
                className="size-9 px-0 [&>svg]:size-5"
                aria-label={`More options for ${name} quota`}
              >
                <DotsThreeIcon weight="bold" />
              </Button>
            }
          />
          <Menu.Portal>
            <Menu.Positioner align="end" sideOffset={6} className="z-50">
              <Menu.Popup className="min-w-40 rounded-xl border border-(--color-border) bg-(--color-surface) p-1 text-(--color-text-primary) shadow-lg outline-none">
                <Menu.Item
                  className={MENU_ITEM}
                  onClick={() => setModal("info")}
                >
                  <InfoIcon />
                  Details
                </Menu.Item>
                <Menu.Item
                  className={`${MENU_ITEM} text-destructive`}
                  onClick={() => setModal("delete")}
                >
                  <TrashIcon />
                  Remove
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>

      <div className="min-w-0 space-y-2">
        <h2 className="truncate text-xl font-semibold">{name}</h2>
        <QuotaBadges quota={quota} />
      </div>

      <dl className="grid grid-cols-2 divide-x divide-border py-1 text-center">
        {[
          {
            label: "Messages",
            value: quota.min_msg,
            icon: ChatCenteredIcon,
          },
          { label: "Mod Stats", value: quota.min_ms, icon: GavelIcon },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex min-w-0 flex-col-reverse px-2">
            <dt className="text-xs text-(--color-text-secondary)">{label}</dt>
            <dd className="flex items-center justify-center gap-1.5 text-lg font-semibold tabular-nums">
              <Icon
                aria-hidden
                weight="fill"
                className="size-4 shrink-0 text-(--color-primary)"
              />
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <Button
        variant="secondary"
        className="w-full"
        icon={<PencilSimpleIcon />}
        aria-label={`Edit ${name} quota`}
        onClick={() => setModal("edit")}
      >
        Edit quota
      </Button>

      <Sheet open={modal === "info"} onOpenChange={(o) => !o && close()}>
        <SheetContent
          side={side}
          aria-describedby={undefined}
          className={
            side === "bottom"
              ? "max-h-[85dvh] overflow-y-auto rounded-t-2xl"
              : "overflow-y-auto"
          }
        >
          <SheetHeader>
            <div className="flex items-center gap-3 pr-8">
              <QuotaRoleIcon url={quota.role.icon_url} />
              <div className="min-w-0 space-y-1">
                <SheetTitle className="truncate text-xl font-bold">
                  {name}
                </SheetTitle>
                <QuotaBadges quota={quota} />
              </div>
            </div>
          </SheetHeader>
          <div className="px-4 pb-6">
            <QuotaFields quota={quota} />
            {/* Add future detail sections here */}
          </div>
        </SheetContent>
      </Sheet>
      {modal === "edit" && (
        <QuotaFormModal guildId={guildId} quota={quota} onClose={close} />
      )}
      <Dialog open={modal === "delete"} onOpenChange={(o) => !o && close()}>
        <DialogContent className={MODAL}>
          <DialogHeader>
            <DialogTitle className={MODAL_TITLE}>
              Remove {name} quota?
            </DialogTitle>
          </DialogHeader>
          {remove.isError && (
            <p role="alert" className="text-sm text-destructive">
              Couldn’t remove it.
            </p>
          )}
          <DialogFooter>
            <Button variant="secondary" size="sm" onClick={close}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={remove.isPending}
              onClick={() => remove.mutate(quota.id, { onSuccess: close })}
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
