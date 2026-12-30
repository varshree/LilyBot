import { useEffect, useRef } from "react";
import { useParams, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCaseType } from "@/components/cases/caseTypes";
import {
  GUILD_CASE_COLUMNS,
  GuildCaseFilters,
} from "@/components/cases/GuildCaseFilters";
import { useGuildCases } from "@/hooks/useGuildCases";
import type { GuildCase } from "@/hooks/types";

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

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

function Row({ item }: { item: GuildCase }) {
  const { label, icon: Icon, tone } = getCaseType(item.case_type);

  return (
    <div className={`${GUILD_CASE_COLUMNS} py-2.5`}>
      <Person user={item.target_user} showId />
      <span
        className={`inline-flex items-center gap-1.5 justify-self-start rounded-md px-2 py-1 text-xs font-medium ${tone}`}
      >
        <Icon className="size-3.5 shrink-0" aria-hidden />
        {label}
      </span>
      <Person user={item.moderator} />
      <p className="truncate" title={item.reason ?? undefined}>
        {item.reason || "No reason was given."}
      </p>
      <span>
        {item.created_at && dateFormat.format(new Date(item.created_at))}
      </span>
    </div>
  );
}

export default function GuildCasesPage() {
  const { guildId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const userId = params.get("user");
  const moderatorId = params.get("moderator");
  const caseType = params.get("type");

  const { data, error, loading } = useGuildCases({
    guildId,
    page,
    caseType,
    userId,
    moderatorId,
  });
  const listRef = useRef<HTMLDivElement>(null);

  function update(changes: Record<string, string | null>) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if (!("page" in changes)) next.delete("page");
      return next;
    });
  }

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [page, userId, moderatorId, caseType]);

  const pagination = data?.pagination;

  return (
    <main className="flex h-[calc(100svh-5rem)] min-h-[32rem] w-full min-w-0 flex-col gap-3 p-4 sm:gap-4 sm:p-6 lg:h-[calc(100svh-6rem)]">
      <header className="shrink-0">
        <h1 className="text-2xl font-bold">Cases</h1>
        {pagination && (
          <p className="text-sm text-(--color-text-secondary)">
            {pagination.total_count}{" "}
            {pagination.total_count === 1 ? "case" : "cases"}
          </p>
        )}
      </header>

      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-auto overscroll-contain p-px"
      >
        <div className="min-w-5xl">
          <GuildCaseFilters
            userId={userId}
            moderatorId={moderatorId}
            caseType={caseType}
            onChange={update}
          />

          {loading && (
            <div className="space-y-3 pt-3">
              {[0, 1, 2].map((i) => (
                <Skeleton
                  key={i}
                  className="h-14 w-full bg-(--color-accent-light)"
                />
              ))}
            </div>
          )}

          <ul>
            {data?.cases.map((item) => (
              <li key={item.id} className="border-b border-(--color-border)">
                <Row item={item} />
              </li>
            ))}
          </ul>
        </div>

        {error && (
          <div role="alert" className="space-y-3 py-8 text-center">
            <p>Cases couldn't be loaded.</p>
          </div>
        )}

        {data?.cases.length === 0 && (
          <p className="py-8 text-center text-(--color-text-secondary)">
            {userId || moderatorId || caseType
              ? "No cases match these filters."
              : "This server has no cases."}
          </p>
        )}
      </div>

      {pagination && (pagination.has_prev || pagination.has_next) && (
        <nav
          aria-label="Pagination"
          className="flex shrink-0 items-center justify-between gap-2"
        >
          <Button
            variant="outline"
            disabled={!pagination.has_prev}
            onClick={() => update({ page: String(page - 1) })}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page {pagination.page} of {pagination.max_page}
          </span>
          <Button
            variant="outline"
            disabled={!pagination.has_next}
            onClick={() => update({ page: String(page + 1) })}
          >
            Next
          </Button>
        </nav>
      )}
    </main>
  );
}
