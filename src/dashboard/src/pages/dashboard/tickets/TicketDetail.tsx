import { Link, useLocation, useParams } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTicket } from "@/hooks/useTicket";

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export default function TicketDetailPage() {
  const { ticketId = "" } = useParams();
  const { state } = useLocation();
  const { data, error, loading } = useTicket(ticketId);

  return (
    <main className="w-full space-y-4 p-4 sm:p-6">
      <Link
        to={`/dashboard/tickets${state?.search ?? ""}`}
        className={buttonVariants({ variant: "outline" })}
      >
        Back to tickets
      </Link>

      <h1 className="text-2xl font-bold break-words">Ticket #{ticketId}</h1>

      {loading && (
        <Skeleton className="h-40 w-full bg-(--color-accent-light)" />
      )}

      {error && <p role="alert">This ticket couldn't be loaded.</p>}

      {data && (
        <Card className="gap-3 border-(--color-border) p-4 shadow-none">
          <dl className="space-y-3">
            {[
              ["Type", data.ticket_type],
              ["Server", data.guild.name],
              [
                "Opened",
                data.timestamp
                  ? dateFormat.format(new Date(data.timestamp))
                  : "Unknown",
              ],
              ["Reason", data.reason || "No reason was given."],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-(--color-text-secondary)">
                  {label}
                </dt>
                <dd className="break-words whitespace-pre-wrap">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
    </main>
  );
}
