import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CaseCard } from "@/components/cases/CaseCards";
import { CaseStats } from "@/components/cases/CaseStats";
import { CaseFilters } from "@/components/cases/CaseFilters";
import { useCases } from "@/hooks/useCases";
import { useOverview } from "@/hooks/useOverview";

export default function CasesPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const guildId = params.get("guild");
  const caseType = params.get("type");

  const { data, error, loading, retry } = useCases({ page, guildId, caseType });
  const { data: overview } = useOverview();
  const listRef = useRef<HTMLDivElement>(null);

  function update(key: string, value: string | null) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== "page") next.delete("page");
      return next;
    });
  }

  // Start at the top of the list on a new page or filter
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [page, guildId, caseType]);

  const pagination = data?.pagination;

  return (
    <main className="flex h-[calc(100svh-5rem)] min-h-[32rem] w-full flex-col gap-3 p-4 sm:gap-4 sm:p-6 lg:h-[calc(100svh-6rem)]">
      <header className="shrink-0">
        <h1 className="text-2xl font-bold">Your cases</h1>
        {pagination && (
          <p className="text-sm text-(--color-text-secondary)">
            {pagination.total_count}{" "}
            {pagination.total_count === 1 ? "case" : "cases"}
          </p>
        )}
      </header>

      <CaseStats />

      <CaseFilters
        servers={overview?.servers ?? []}
        guildId={guildId}
        caseType={caseType}
        onChange={update}
      />

      {/* The only part that scrolls */}
      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-px"
      >
        {loading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton
                key={i}
                className="h-28 w-full bg-(--color-accent-light)"
              />
            ))}
          </div>
        )}

        {error && (
          <div role="alert" className="space-y-3 py-8 text-center">
            <p>Your cases couldn't be loaded.</p>
            <Button variant="outline" onClick={retry}>
              Try again
            </Button>
          </div>
        )}

        {data?.cases.length === 0 && (
          <p className="py-8 text-center text-(--color-text-secondary)">
            {guildId || caseType
              ? "No cases match these filters."
              : "You have no cases."}
          </p>
        )}

        <ul className="space-y-3">
          {data?.cases.map((item) => (
            <li key={item.id}>
              <CaseCard item={item} />
            </li>
          ))}
        </ul>
      </div>

      {pagination && (pagination.has_prev || pagination.has_next) && (
        <nav
          aria-label="Pagination"
          className="flex shrink-0 items-center justify-between gap-2"
        >
          <Button
            variant="outline"
            disabled={!pagination.has_prev}
            onClick={() => update("page", String(page - 1))}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page {pagination.page} of {pagination.max_page}
          </span>
          <Button
            variant="outline"
            disabled={!pagination.has_next}
            onClick={() => update("page", String(page + 1))}
          >
            Next
          </Button>
        </nav>
      )}
    </main>
  );
}
