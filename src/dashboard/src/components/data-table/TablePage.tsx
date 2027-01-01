import { useEffect, useRef, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import Button from "@/components/button/Button";
import { Skeleton } from "@/components/ui/skeleton";

export function TablePage({
  title,
  noun,
  count,
  stats,
  tableClassName,
  loading,
  error,
  empty,
  pagination,
  onPage,
  children,
}: {
  title: string;
  noun: string;
  count?: number;
  stats?: ReactNode;
  tableClassName: string;
  loading: boolean;
  error?: ReactNode;
  empty?: string | false;
  pagination?: {
    page: number;
    max_page: number;
    has_prev: boolean;
    has_next: boolean;
  };
  onPage: (page: number) => void;
  children: ReactNode;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [params] = useSearchParams();
  const search = params.toString();

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [search]);

  return (
    <main className="flex h-[calc(100svh-5rem)] min-h-[32rem] w-full min-w-0 flex-col gap-3 p-4 sm:gap-4 sm:p-6 lg:h-[calc(100svh-6rem)]">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{title}</h1>
          {count !== undefined && (
            <p className="text-sm text-(--color-text-secondary)">
              {count} {count === 1 ? noun : `${noun}s`}
            </p>
          )}
        </div>
        {stats}
      </header>

      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-auto overscroll-contain p-px"
      >
        <div className={tableClassName}>
          {children}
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
        </div>

        {error && (
          <div role="alert" className="space-y-3 py-8 text-center">
            {error}
          </div>
        )}

        {empty && (
          <p className="py-8 text-center text-(--color-text-secondary)">
            {empty}
          </p>
        )}
      </div>

      {pagination && (pagination.has_prev || pagination.has_next) && (
        <nav
          aria-label="Pagination"
          className="flex shrink-0 items-center justify-between gap-2"
        >
          <Button
            variant="secondary"
            size="sm"
            disabled={!pagination.has_prev}
            onClick={() => onPage(pagination.page - 1)}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page {pagination.page} of {pagination.max_page}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={!pagination.has_next}
            onClick={() => onPage(pagination.page + 1)}
          >
            Next
          </Button>
        </nav>
      )}
    </main>
  );
}
