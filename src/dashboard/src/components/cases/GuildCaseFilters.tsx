import type { FormEvent } from "react";
import Button from "../button/Button";
import { FilterColumn, FilterOptions } from "@/components/ColumnFilter";
import { CASE_TYPES, getCaseType } from "./caseTypes";

export const GUILD_CASE_COLUMNS =
  "grid grid-cols-[14rem_11rem_14rem_minmax(10rem,1fr)_11rem] items-center gap-x-3 px-3 text-sm";

type Props = {
  userId: string | null;
  moderatorId: string | null;
  caseType: string | null;
  onChange: (changes: Record<string, string | null>) => void;
};

function IdFilter({
  label,
  value,
  onApply,
}: {
  label: string;
  value: string | null;
  onApply: (value: string | null) => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = String(new FormData(event.currentTarget).get("id"));
    // Keeps digits only, so pasted mentions like <@123> work
    onApply(raw.replace(/\D/g, "") || null);
  }

  return (
    <form onSubmit={submit} className="grid gap-2">
      <input
        name="id"
        aria-label={`${label} ID`}
        placeholder={`${label} ID`}
        defaultValue={value ?? ""}
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        className="h-9 w-full rounded-lg border border-(--color-border) bg-(--color-bg) px-2.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-(--btn-primary-bg)"
      />
      <div className="flex justify-end gap-2">
        {value && (
          <Button variant="secondary" size="sm" onClick={() => onApply(null)}>
            Clear
          </Button>
        )}
        <Button type="submit" size="sm">
          Apply
        </Button>
      </div>
    </form>
  );
}

export function GuildCaseFilters({
  userId,
  moderatorId,
  caseType,
  onChange,
}: Props) {
  const types = [
    { value: null, label: "All types" },
    ...Object.entries(CASE_TYPES).map(([value, { label }]) => ({
      value,
      label,
    })),
  ];

  return (
    <div
      className={`${GUILD_CASE_COLUMNS} sticky top-0 z-10 h-11 border-y border-(--color-border) bg-(--color-bg) font-medium text-(--color-text-secondary)`}
    >
      <FilterColumn label="User" active={userId}>
        {(close) => (
          <IdFilter
            label="User"
            value={userId}
            onApply={(user) => {
              onChange({ user });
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
            options={types}
            value={caseType}
            onSelect={(type) => {
              onChange({ type });
              close();
            }}
          />
        )}
      </FilterColumn>

      <FilterColumn label="Moderator" active={moderatorId}>
        {(close) => (
          <IdFilter
            label="Moderator"
            value={moderatorId}
            onApply={(moderator) => {
              onChange({ moderator });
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
