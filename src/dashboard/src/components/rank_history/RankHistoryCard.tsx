import { ShieldIcon, TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { DiscordUserRef, RankUpdate, RoleRef } from "@/hooks/types";
import { RANK_HISTORY_COLUMNS } from "./RankHistoryFilters";

const MUTED = "text-(--color-text-secondary)";
const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const userName = (u: DiscordUserRef) => u.global_name || u.username || u.id;
const formatDate = (t: string | null) =>
  t ? dateFormat.format(new Date(t)) : "Unknown date";

function User({ user, size }: { user: DiscordUserRef; size: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar className={`shrink-0 ${size}`}>
        <AvatarImage src={user.avatar_url ?? undefined} alt="" />
        <AvatarFallback>
          {userName(user).charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <span className="truncate">{userName(user)}</span>
    </div>
  );
}

function Role({ role }: { role: RoleRef | null }) {
  const name = role?.name ?? "No rank";
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5" title={name}>
      {role?.icon_url ? (
        <img
          src={role.icon_url}
          alt=""
          className="size-6 shrink-0 object-contain"
        />
      ) : (
        <ShieldIcon
          aria-hidden
          className="size-6 shrink-0 text-(--color-primary)"
        />
      )}
      <span className="truncate">{name}</span>
    </span>
  );
}

function TypeBadge({ type }: { type: RankUpdate["update_type"] }) {
  const up = type === "promotion";
  const Icon = up ? TrendUpIcon : TrendDownIcon;
  return (
    <Badge
      className={`gap-1 justify-self-start rounded-md ${
        up ? "bg-emerald-500/15 text-emerald-600" : "bg-red-500/15 text-red-500"
      }`}
    >
      <Icon className="size-3" />
      {up ? "Promotion" : "Demotion"}
    </Badge>
  );
}

export function RankHistoryCard({ item }: { item: RankUpdate }) {
  return (
    <div
      className={`${RANK_HISTORY_COLUMNS} py-2.5 transition-colors hover:bg-(--color-accent-light)/40`}
    >
      <div className="min-w-0 font-medium">
        <User user={item.staff} size="size-9" />
      </div>
      <TypeBadge type={item.update_type} />
      <Role role={item.old_role} />
      <Role role={item.new_role} />
      <p className="line-clamp-2 min-w-0 break-words" title={item.reason ?? ""}>
        {item.reason || "No reason was given."}
      </p>
      <User user={item.updated_by} size="size-6" />
      <span className={MUTED}>{formatDate(item.timestamp)}</span>
    </div>
  );
}
