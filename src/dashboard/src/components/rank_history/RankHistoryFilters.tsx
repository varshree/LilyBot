import { FilterColumn, FilterOptions } from "@/components/ColumnFilter";
import type { HistoryFilters } from "@/hooks/types";
import { useStaffOverview } from "@/hooks/useStaffOverview";
import { useStaffRanks } from "@/hooks/useStaffRanks";

export const RANK_HISTORY_COLUMNS =
  "grid grid-cols-[12rem_7.5rem_10rem_10rem_minmax(8rem,1fr)_9rem_11rem] items-center gap-x-3 px-3 text-sm";

type Option = { value: string; label: string };

export function RankHistoryFilters({
  guildId,
  filters,
  onChange,
}: {
  guildId: string | undefined;
  filters: HistoryFilters;
  onChange: (changes: Record<string, string | null>) => void;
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

  function column(
    key: keyof HistoryFilters,
    label: string,
    all: string,
    options: Option[],
  ) {
    const value = filters[key] ?? null;
    return (
      <FilterColumn
        label={label}
        active={
          value && (options.find((o) => o.value === value)?.label ?? value)
        }
      >
        {(close) => (
          <FilterOptions
            options={[{ value: null, label: all }, ...options]}
            value={value}
            onSelect={(next) => {
              if (next !== value) onChange({ [key]: next });
              close();
            }}
          />
        )}
      </FilterColumn>
    );
  }

  return (
    <div
      className={`${RANK_HISTORY_COLUMNS} sticky top-0 z-10 h-11 border-y border-(--color-border) bg-(--color-bg) font-medium text-(--color-text-secondary)`}
    >
      {column("staff_id", "Staff", "All staff", people)}
      {column("update_type", "Type", "All updates", [
        { value: "promotion", label: "Promotions" },
        { value: "demotion", label: "Demotions" },
      ])}
      {column("old_role_id", "Old rank", "Any rank", roles)}
      {column("new_role_id", "New rank", "Any rank", roles)}
      <span>Reason</span>
      {column("updated_by", "Updated by", "Anyone", people)}
      <span>Date</span>
    </div>
  );
}
