import { useEffect, useRef } from "react";
import { useParams, useSearchParams } from "react-router";
import Button from "@/components/button/Button";
import { Skeleton } from "@/components/ui/skeleton";
import { RankHistoryCard } from "@/components/rank_history/RankHistoryCard";
import { RankHistoryFilters } from "@/components/rank_history/RankHistoryFilters";
import { useRankHistory } from "@/hooks/useRankHistory";
import type { HistoryFilters } from "@/hooks/types";
import { HttpError } from "@/lib/api";

export default function RankHistory() {
  const { guildId } = useParams();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const filters: HistoryFilters = {
    staff_id: params.get("staff_id"),
    updated_by: params.get("updated_by"),
    update_type: params.get("update_type"),
    old_role_id: params.get("old_role_id"),
    new_role_id: params.get("new_role_id"),
  };
  const { data, error, isPending } = useRankHistory(guildId, page, filters);
  const listRef = useRef<HTMLDivElement>(null);
  const search = params.toString();

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [search]);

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

  return (
    <main className="flex min-w-0 h-[calc(100svh-5rem)] min-h-[32rem] w-full flex-col gap-3 p-4 sm:gap-4 sm:p-6 lg:h-[calc(100svh-6rem)]">
      <header className="shrink-0">
        <h1 className="text-2xl font-bold">Rank history</h1>
        {data && (
          <p className="text-sm text-(--color-text-secondary)">
            {data.total_count} {data.total_count === 1 ? "update" : "updates"}
          </p>
        )}
      </header>

      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-auto overscroll-contain p-px"
      >
        <div className="min-w-[74rem]">
          <RankHistoryFilters
            guildId={guildId}
            filters={filters}
            onChange={update}
          />

          {isPending && (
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
            {data?.items.map((item) => (
              <li key={item.id} className="border-b border-(--color-border)">
                <RankHistoryCard item={item} />
              </li>
            ))}
          </ul>
        </div>

        {error && !data && (
          <p role="alert" className="py-8 text-center">
            {error instanceof HttpError && error.status === 403
              ? "You don’t have permission to view rank history."
              : "Rank history couldn’t be loaded. Refresh the page to try again."}
          </p>
        )}

        {data?.items.length === 0 && (
          <p className="py-8 text-center text-(--color-text-secondary)">
            {Object.values(filters).some(Boolean)
              ? "No updates match these filters."
              : "No rank updates yet."}
          </p>
        )}
      </div>

      {data && (data.has_prev || data.has_next) && (
        <nav
          aria-label="Pagination"
          className="flex shrink-0 items-center justify-between gap-2"
        >
          <Button
            variant="secondary"
            size="sm"
            disabled={!data.has_prev}
            onClick={() => update({ page: String(page - 1) })}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page {data.page} of {data.max_page}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={!data.has_next}
            onClick={() => update({ page: String(page + 1) })}
          >
            Next
          </Button>
        </nav>
      )}
    </main>
  );
}
