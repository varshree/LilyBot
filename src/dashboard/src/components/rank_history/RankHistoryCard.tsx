import { useState } from "react";
import {
  ArrowRight,
  Eye,
  Shield,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import Button from "@/components/button/Button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type {
  HistoryRole,
  HistoryUser,
  RankUpdate,
} from "@/hooks/useRankHistory";

const MUTED = "text-(--color-text-secondary)";
const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const userName = (u: HistoryUser) => u.name ?? `ID ${u.id}`;
const formatDate = (t: string | null) =>
  t ? dateFormat.format(new Date(t)) : "Unknown date";

function UserAvatar({
  user,
  className,
}: {
  user: HistoryUser;
  className: string;
}) {
  return (
    <Avatar className={className}>
      <AvatarImage src={user.avatar_url ?? undefined} alt="" />
      <AvatarFallback>{(user.name ?? "?").charAt(0)}</AvatarFallback>
    </Avatar>
  );
}

function Role({ role, full }: { role: HistoryRole | null; full: boolean }) {
  const name = role?.name ?? "No rank";
  const size = "size-7 shrink-0 sm:size-9";
  return (
    <span className="inline-flex min-w-0 items-center gap-2" title={name}>
      {role?.role_icon_url ? (
        <img
          src={role.role_icon_url}
          alt=""
          className={`${size} object-contain`}
        />
      ) : (
        <Shield aria-hidden className={`${size} text-(--color-primary)`} />
      )}
      {/* On phones the name is only read by screen readers */}
      <span
        className={
          full ? "truncate text-sm" : "sr-only sm:not-sr-only sm:truncate"
        }
      >
        {name}
      </span>
    </span>
  );
}

function Transition({
  item,
  full = false,
}: {
  item: RankUpdate;
  full?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <Role role={item.old_role} full={full} />
      <ArrowRight aria-label="to" className="size-4 text-(--color-primary)" />
      <Role role={item.new_role} full={full} />
    </div>
  );
}

function TypeBadge({ type }: { type: RankUpdate["update_type"] }) {
  const up = type === "promotion";
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <Badge
      className={`gap-1 rounded-full ${
        up ? "bg-emerald-500/15 text-emerald-600" : "bg-red-500/15 text-red-500"
      }`}
    >
      <Icon className="size-3" />
      {up ? "Promotion" : "Demotion"}
    </Badge>
  );
}

export function RankHistoryCard({ item }: { item: RankUpdate }) {
  const [open, setOpen] = useState(false);

  return (
    <Card className="flex-row items-center gap-3 p-4! sm:items-start shadow-none sm:gap-4 sm:p-5!">
      <UserAvatar user={item.staff} className="size-14 shrink-0 sm:size-16" />

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="truncate font-semibold sm:text-lg">
            {userName(item.staff)}
          </h2>
          <TypeBadge type={item.update_type} />
        </div>
        <Transition item={item} />
        <p className="hidden text-sm break-words sm:block">
          {item.reason || "No reason was given."}
        </p>
        <div className={`hidden items-center gap-2 text-sm sm:flex ${MUTED}`}>
          <UserAvatar user={item.updated_by} className="size-5" />
          <span className="truncate">By {userName(item.updated_by)}</span>
          <span className="ml-auto shrink-0">{formatDate(item.timestamp)}</span>
        </div>
      </div>

      <Button
        variant="secondary"
        size="sm"
        className="size-9 min-h-9 shrink-0 px-0 sm:hidden [&_svg]:size-4"
        aria-label={`View details for ${userName(item.staff)}`}
        onClick={() => setOpen(true)}
      >
        <Eye />
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[80svh] overflow-y-auto rounded-t-2xl bg-card"
        >
          <SheetHeader>
            <SheetTitle>Rank details</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 px-4 pb-6">
            {(
              [
                ["Staff", item.staff],
                ["Updated by", item.updated_by],
              ] as const
            ).map(([label, user]) => (
              <div key={label} className="flex items-center gap-3">
                <UserAvatar user={user} className="size-10" />
                <div className="min-w-0">
                  <p className={`text-xs ${MUTED}`}>{label}</p>
                  <p className="truncate font-semibold">{userName(user)}</p>
                </div>
              </div>
            ))}
            <TypeBadge type={item.update_type} />
            <Transition item={item} full />
            <p className="break-words">
              {item.reason || "No reason was given."}
            </p>
            <p className={`text-sm ${MUTED}`}>{formatDate(item.timestamp)}</p>
          </div>
        </SheetContent>
      </Sheet>
    </Card>
  );
}
