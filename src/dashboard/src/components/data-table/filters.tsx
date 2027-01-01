import type { ReactNode } from "react";
import { HardDrivesIcon } from "@phosphor-icons/react";
import { FilterColumn, FilterOptions } from "@/components/ColumnFilter";

export type FilterOption = { value: string; label: string; icon?: ReactNode };
export type Server = { id: string; name: string; icon_url: string | null };

export function SelectFilter({
  label,
  all,
  allIcon,
  options,
  value,
  onChange,
}: {
  label: string;
  all: string;
  allIcon?: ReactNode;
  options: FilterOption[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  return (
    <FilterColumn
      label={label}
      active={value && (options.find((o) => o.value === value)?.label ?? value)}
    >
      {(close) => (
        <FilterOptions
          options={[{ value: null, label: all, icon: allIcon }, ...options]}
          value={value}
          onSelect={(next) => {
            if (next !== value) onChange(next);
            close();
          }}
        />
      )}
    </FilterColumn>
  );
}

export function ServerFilter({
  servers,
  value,
  onChange,
}: {
  servers: Server[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const icon = <HardDrivesIcon className="size-4 shrink-0" aria-hidden />;
  return (
    <SelectFilter
      label="Server"
      all="All servers"
      allIcon={icon}
      value={value}
      onChange={onChange}
      options={servers.map((s) => ({
        value: s.id,
        label: s.name,
        icon: s.icon_url ? (
          <img
            src={s.icon_url}
            alt=""
            className="size-4 shrink-0 rounded-full"
          />
        ) : (
          icon
        ),
      }))}
    />
  );
}
