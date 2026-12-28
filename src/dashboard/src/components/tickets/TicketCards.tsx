import { EyeIcon, TicketIcon } from "@phosphor-icons/react";
import { Link, useLocation } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import type { Ticket } from "@/hooks/types";
import { TICKET_COLUMNS } from "./TicketFilters";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function TicketCard({ item }: { item: Ticket }) {
  const openedAt = item.timestamp ? new Date(item.timestamp) : null;
  const { search } = useLocation();

  return (
    <div
      className={`${TICKET_COLUMNS} py-2.5 transition-colors hover:bg-(--color-accent-light)/40`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {item.guild.icon_url ? (
          <img
            src={item.guild.icon_url}
            alt=""
            className="size-9 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--color-accent-light) font-semibold text-(--color-primary)"
          >
            {item.guild.name.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="min-w-0 leading-tight">
          <p className="truncate font-medium">{item.guild.name}</p>
          <h2 className="truncate text-xs text-(--color-text-secondary)">
            #{item.id}
          </h2>
        </div>
      </div>

      <span className="inline-flex min-w-0 items-center gap-1.5 justify-self-start rounded-md bg-(--color-accent-light) px-2 py-1 text-xs font-medium text-(--color-primary) capitalize">
        <TicketIcon className="size-3.5 shrink-0" aria-hidden />
        <span className="max-w-32 truncate">
          {item.ticket_type.replaceAll("_", " ")}
        </span>
      </span>

      <p className="col-start-3 min-w-0 truncate">
        {item.reason || "No reason was given."}
      </p>

      {openedAt && (
        <time
          dateTime={openedAt.toISOString()}
          className="col-start-4 text-(--color-text-secondary)"
        >
          {dateFormat.format(openedAt)}
        </time>
      )}

      <Link
        to={`/dashboard/tickets/${item.id}`}
        state={{ search }}
        aria-label={`View details for ticket ${item.id}`}
        className={buttonVariants({
          variant: "ghost",
          size: "icon",
          className: "col-start-5",
        })}
      >
        <EyeIcon />
      </Link>
    </div>
  );
}
