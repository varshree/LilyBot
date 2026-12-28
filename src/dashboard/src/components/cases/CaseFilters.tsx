import { HardDrivesIcon, ShapesIcon } from "@phosphor-icons/react";
import { FilterColumn, FilterOptions } from "@/components/ColumnFilter";
import { CASE_TYPES, getCaseType } from "./caseTypes";

export const CASE_COLUMNS =
  "grid grid-cols-[14rem_11rem_minmax(0,1fr)_8rem_2.25rem] items-center gap-x-3 px-3 text-sm";

type Props = {
  servers: { id: string; name: string; icon_url: string | null }[];
  guildId: string | null;
  caseType: string | null;
  onChange: (changes: Record<string, string | null>) => void;
};

export function CaseFilters({ servers, guildId, caseType, onChange }: Props) {
  const serverIcon = <HardDrivesIcon className="size-4 shrink-0" aria-hidden />;

  const serverOptions = [
    { value: null, label: "All servers", icon: serverIcon },
    ...servers.map((s) => ({
      value: s.id,
      label: s.name,
      icon: s.icon_url ? (
        <img src={s.icon_url} alt="" className="size-4 shrink-0 rounded-full" />
      ) : (
        serverIcon
      ),
    })),
  ];

  const typeOptions = [
    {
      value: null,
      label: "All types",
      icon: <ShapesIcon className="size-4 shrink-0" aria-hidden />,
    },
    ...Object.entries(CASE_TYPES).map(([value, { label, icon: Icon }]) => ({
      value,
      label,
      icon: <Icon className="size-4 shrink-0" aria-hidden />,
    })),
  ];

  return (
    <div
      className={`${CASE_COLUMNS} sticky top-0 z-10 h-11 border-y border-(--color-border) bg-(--color-bg) font-medium text-(--color-text-secondary)`}
    >
      <FilterColumn
        label="Server"
        active={
          guildId && (servers.find((s) => s.id === guildId)?.name ?? guildId)
        }
      >
        {(close) => (
          <FilterOptions
            options={serverOptions}
            value={guildId}
            onSelect={(guild) => {
              if (guild !== guildId) onChange({ guild });
              close();
            }}
          />
        )}
      </FilterColumn>

      <FilterColumn
        label="Type"
        active={caseType && getCaseType(caseType).label}
      >
        {(close) => (
          <FilterOptions
            options={typeOptions}
            value={caseType}
            onSelect={(type) => {
              if (type !== caseType) onChange({ type });
              close();
            }}
          />
        )}
      </FilterColumn>

      <span>Reason</span>
      <span>Date</span>
    </div>
  );
}
