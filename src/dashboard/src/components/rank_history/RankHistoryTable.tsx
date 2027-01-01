import { ShieldIcon, TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DataTable } from "@/components/data-table/DataTable";
import { DateCell, Tag } from "@/components/data-table/cells";
import {
  SelectFilter,
  type FilterOption,
} from "@/components/data-table/filters";
import type {
  DiscordUserRef,
  HistoryFilters,
  RankUpdate,
  RoleRef,
} from "@/hooks/types";
import { useStaffOverview } from "@/hooks/useStaffOverview";
import { useStaffRanks } from "@/hooks/useStaffRanks";

const userName = (u: DiscordUserRef) => u.global_name || u.username || u.id;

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

export function RankHistoryTable({
  items,
  guildId,
  filters,
  onChange,
}: {
  items: RankUpdate[];
  guildId: string | undefined;
  filters: HistoryFilters;
  onChange: (changes: Record<string, string | null>) => void;
}) {
  const { data: overview } = useStaffOverview(guildId);
  const { data: ranks } = useStaffRanks(guildId);

  const people: FilterOption[] = (overview?.roles ?? []).flatMap((group) =>
    group.staff.map(({ staff }) => {
      const { user } = staff.member;
      return {
        value: user.id,
        label: user.global_name ?? user.username ?? `ID ${user.id}`,
      };
    }),
  );
  const roles: FilterOption[] = (ranks ?? []).map((r) => ({
    value: r.id,
    label: r.name,
  }));

  const filter = (
    key: keyof HistoryFilters,
    label: string,
    all: string,
    options: FilterOption[],
  ) => (
    <SelectFilter
      label={label}
      all={all}
      options={options}
      value={filters[key] ?? null}
      onChange={(next) => onChange({ [key]: next })}
    />
  );

  return (
    <DataTable
      items={items}
      rowKey={(r) => String(r.id)}
      columns={[
        {
          key: "staff",
          width: "12rem",
          header: filter("staff_id", "Staff", "All staff", people),
          cell: (r) => (
            <div className="min-w-0 font-medium">
              <User user={r.staff} size="size-9" />
            </div>
          ),
        },
        {
          key: "type",
          width: "7.5rem",
          header: filter("update_type", "Type", "All updates", [
            { value: "promotion", label: "Promotions" },
            { value: "demotion", label: "Demotions" },
          ]),
          cell: (r) => {
            const up = r.update_type === "promotion";
            const Icon = up ? TrendUpIcon : TrendDownIcon;
            return (
              <Tag
                tone={
                  up
                    ? "bg-emerald-500/15 text-emerald-600"
                    : "bg-red-500/15 text-red-500"
                }
                icon={<Icon className="size-3 shrink-0" aria-hidden />}
              >
                {up ? "Promotion" : "Demotion"}
              </Tag>
            );
          },
        },
        {
          key: "old",
          width: "10rem",
          header: filter("old_role_id", "Old rank", "Any rank", roles),
          cell: (r) => <Role role={r.old_role} />,
        },
        {
          key: "new",
          width: "10rem",
          header: filter("new_role_id", "New rank", "Any rank", roles),
          cell: (r) => <Role role={r.new_role} />,
        },
        {
          key: "reason",
          width: "minmax(8rem,1fr)",
          header: "Reason",
          cell: (r) => (
            <p
              className="line-clamp-2 min-w-0 break-words"
              title={r.reason ?? ""}
            >
              {r.reason || "No reason was given."}
            </p>
          ),
        },
        {
          key: "by",
          width: "9rem",
          header: filter("updated_by", "Updated by", "Anyone", people),
          cell: (r) => <User user={r.updated_by} size="size-6" />,
        },
        {
          key: "date",
          width: "11rem",
          header: "Date",
          cell: (r) => (
            <DateCell value={r.timestamp} withTime fallback="Unknown date" />
          ),
        },
      ]}
    />
  );
}
