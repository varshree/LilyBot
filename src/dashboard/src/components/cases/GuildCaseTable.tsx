import type { FormEvent } from "react";
import Button from "@/components/button/Button";
import { FilterColumn } from "@/components/ColumnFilter";
import { DataTable } from "@/components/data-table/DataTable";
import { DateCell, ReasonCell } from "@/components/data-table/cells";
import { SelectFilter } from "@/components/data-table/filters";
import type { GuildCase } from "@/hooks/types";
import { CASE_TYPES } from "./caseTypes";
import { CaseTypeTag } from "./CaseTypeTag";

function Person({
  user,
  showId,
}: {
  user: GuildCase["moderator"];
  showId?: boolean;
}) {
  const name = user.global_name || user.username || user.id;

  return (
    <div className="flex min-w-0 items-center gap-2">
      {user.avatar_url ? (
        <img
          src={user.avatar_url}
          alt=""
          className="size-8 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--color-accent-light) font-semibold"
        >
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      <div className="min-w-0 leading-tight">
        <p className="truncate font-medium">{name}</p>
        {showId && (
          <p className="truncate text-xs text-(--color-text-secondary)">
            {user.id}
          </p>
        )}
      </div>
    </div>
  );
}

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
    <FilterColumn label={label} active={value}>
      {(close) => (
        <form
          onSubmit={(e) => {
            submit(e);
            close();
          }}
          className="grid gap-2"
        >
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
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onApply(null);
                  close();
                }}
              >
                Clear
              </Button>
            )}
            <Button type="submit" size="sm">
              Apply
            </Button>
          </div>
        </form>
      )}
    </FilterColumn>
  );
}

export function GuildCaseTable({
  items,
  userId,
  moderatorId,
  caseType,
  onChange,
}: {
  items: GuildCase[];
  userId: string | null;
  moderatorId: string | null;
  caseType: string | null;
  onChange: (changes: Record<string, string | null>) => void;
}) {
  return (
    <DataTable
      items={items}
      rowKey={(c) => String(c.id)}
      columns={[
        {
          key: "user",
          width: "14rem",
          header: (
            <IdFilter
              label="User"
              value={userId}
              onApply={(user) => onChange({ user })}
            />
          ),
          cell: (c) => <Person user={c.target_user} showId />,
        },
        {
          key: "type",
          width: "11rem",
          header: (
            <SelectFilter
              label="Type"
              all="All types"
              value={caseType}
              onChange={(type) => onChange({ type })}
              options={Object.entries(CASE_TYPES).map(([value, { label }]) => ({
                value,
                label,
              }))}
            />
          ),
          cell: (c) => <CaseTypeTag type={c.case_type} />,
        },
        {
          key: "moderator",
          width: "14rem",
          header: (
            <IdFilter
              label="Moderator"
              value={moderatorId}
              onApply={(moderator) => onChange({ moderator })}
            />
          ),
          cell: (c) => <Person user={c.moderator} />,
        },
        {
          key: "reason",
          width: "minmax(10rem,1fr)",
          header: "Reason",
          cell: (c) => <ReasonCell reason={c.reason} />,
        },
        {
          key: "date",
          width: "11rem",
          header: "Date",
          cell: (c) => <DateCell value={c.created_at} withTime />,
        },
      ]}
    />
  );
}
