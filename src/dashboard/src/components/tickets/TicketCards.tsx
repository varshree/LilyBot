import { Eye, MessageSquareText, Ticket as TicketIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Ticket } from "@/hooks/useTickets";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function TicketCard({ item }: { item: Ticket }) {
  const openedAt = item.timestamp ? new Date(item.timestamp) : null;

  const { search } = useLocation();

  return (
    <Card className="flex-row items-center gap-4 border-(--color-border) p-4! shadow-none sm:p-5!">
      {item.guild.icon_url ? (
        <img
          src={item.guild.icon_url}
          alt=""
          className="size-16 shrink-0 self-center rounded-lg object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="grid size-16 shrink-0 place-items-center self-center rounded-lg bg-(--color-accent-light) text-lg font-semibold text-(--color-primary)"
        >
          {item.guild.name.charAt(0).toUpperCase()}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-2 text-base sm:text-[1.375rem] font-semibold capitalize">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-(--color-accent-light) text-(--color-primary)">
            <TicketIcon className="size-4" aria-hidden />
          </span>
          <span className="min-w-0 truncate">
            {item.ticket_type.replaceAll("_", " ")}{" "}
            <span className="font-normal text-(--color-text-secondary)">
              #{item.id}
            </span>
          </span>
        </h2>
        <div className="mt-2 flex items-start gap-1.5 text-xs sm:text-base">
          <MessageSquareText
            className="mt-px size-3.5 shrink-0 sm:mt-1 sm:size-4 text-(--color-primary)"
            aria-hidden
          />
          <p className="line-clamp-2 min-w-0 break-words">
            {item.reason || "No reason was given."}
          </p>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[0.6875rem] sm:text-sm text-(--color-text-secondary)">
          <span className="truncate">{item.guild.name}</span>
          {openedAt && (
            <time
              dateTime={openedAt.toISOString()}
              className="ml-auto shrink-0"
            >
              {dateFormat.format(openedAt)}
            </time>
          )}
        </div>
      </div>

      <Link
        to={`/dashboard/tickets/${item.id}`}
        state={{ search }}
        aria-label={`View details for ticket ${item.id}`}
        className={buttonVariants({
          variant: "ghost",
          size: "icon",
          className: "shrink-0 self-start",
        })}
      >
        <Eye />
      </Link>
    </Card>
  );
}
