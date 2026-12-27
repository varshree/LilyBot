import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStaffOverview } from "@/hooks/useStaffOverview";
import { useStaffRanks } from "@/hooks/useStaffRanks";
import type { HistoryFilters } from "@/hooks/useRankHistory";

type Option = { value: string; label: string };

export function RankHistoryFilters({
  guildId,
  filters,
  onChange,
}: {
  guildId: string | undefined;
  filters: HistoryFilters;
  onChange: (key: keyof HistoryFilters, value: string | null) => void;
}) {
  const { data: overview } = useStaffOverview(guildId);
  const { data: ranks } = useStaffRanks(guildId);

  const people: Option[] = (overview?.roles ?? []).flatMap((group) =>
    group.staff.map(({ staff }) => {
      const { user } = staff.member;
      return {
        value: user.id,
        label: user.global_name ?? user.username ?? `ID ${user.id}`,
      };
    }),
  );
  const roles: Option[] = (ranks ?? []).map((r) => ({
    value: r.id,
    label: r.name,
  }));

  const selects: [keyof HistoryFilters, string, Option[]][] = [
    ["update_type", "All updates", [
      { value: "promotion", label: "Promotions" },
      { value: "demotion", label: "Demotions" },
    ]],
    ["staff_id", "All staff", people],
    ["updated_by", "Updated by anyone", people],
    ["old_role_id", "From any rank", roles],
    ["new_role_id", "To any rank", roles],
  ];

  return (
    <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {selects.map(([key, all, options]) => {
        const items = [{ value: "all", label: all }, ...options];
        return (
          <Select
            key={key}
            value={filters[key] ?? "all"}
            items={items}
            onValueChange={(v) =>
              onChange(key, v === "all" ? null : (v as string))
            }
          >
            <SelectTrigger aria-label={all} className="w-full border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {items.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      })}
    </div>
  );
}
