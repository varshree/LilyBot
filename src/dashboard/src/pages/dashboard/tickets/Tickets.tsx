import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import Button from "@/components/button/Button";
import { Skeleton } from "@/components/ui/skeleton";
import { TicketCard } from "@/components/tickets/TicketCards";
import { TicketStats } from "@/components/tickets/TicketStats";
import { TicketFilters } from "@/components/tickets/TicketFilters";
import { useTicketTypes } from "@/hooks/useTicketTypes";
import { useTickets } from "@/hooks/useTickets";
import { useOverview } from "@/hooks/useOverview";

export default function TicketsPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const guildId = params.get("guild");
  const ticketType = params.get("type");

  const { data, error, loading } = useTickets({
    page,
    guildId,
    ticketType,
  });
  const { data: overview } = useOverview();
  const ticketTypes = useTicketTypes();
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
  }, [page, guildId, ticketType]);

  const pagination = data?.pagination;

  return (
    <main className="flex min-w-0 h-[calc(100svh-5rem)] min-h-[32rem] w-full flex-col gap-3 p-4 sm:gap-4 sm:p-6 lg:h-[calc(100svh-6rem)]">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Your tickets</h1>
          {pagination && (
            <p className="text-sm text-(--color-text-secondary)">
              {pagination.total_count}{" "}
              {pagination.total_count === 1 ? "ticket" : "tickets"}
            </p>
          )}
        </div>

        <TicketStats />
      </header>

      {/* The only part that scrolls */}
      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-auto overscroll-contain p-px"
      >
        <div className="min-w-3xl">
          <TicketFilters
            servers={overview?.servers ?? []}
            guildId={guildId}
            ticketType={ticketType}
            ticketTypes={ticketTypes}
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
            {data?.tickets.map((item) => (
              <li key={item.id} className="border-b border-(--color-border)">
                <TicketCard item={item} />
              </li>
            ))}
          </ul>
        </div>

        {error && (
          <div role="alert" className="space-y-3 py-8 text-center">
            <p>Your tickets couldn't be loaded.</p>
          </div>
        )}

        {data?.tickets.length === 0 && (
          <p className="py-8 text-center text-(--color-text-secondary)">
            {guildId || ticketType
              ? "No tickets match these filters."
              : "You have no tickets."}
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
            disabled={!pagination.has_prev}
            onClick={() => update({ page: String(page - 1) })}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page {pagination.page} of {pagination.max_page}
          </span>
          <Button
            variant="secondary"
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
