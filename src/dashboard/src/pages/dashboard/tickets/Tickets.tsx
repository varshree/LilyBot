import { TablePage } from "@/components/data-table/TablePage";
import { TicketStats } from "@/components/tickets/TicketStats";
import { TicketTable } from "@/components/tickets/TicketTable";
import { useListParams } from "@/hooks/useListParams";
import { useOverview } from "@/hooks/useOverview";
import { useTickets } from "@/hooks/useTickets";
import { useTicketTypes } from "@/hooks/useTicketTypes";

export default function TicketsPage() {
  const { params, page, update } = useListParams();
  const guildId = params.get("guild");
  const ticketType = params.get("type");
  const { data, error, loading } = useTickets({ page, guildId, ticketType });
  const { data: overview } = useOverview();
  const ticketTypes = useTicketTypes();

  return (
    <TablePage
      title="Your tickets"
      noun="ticket"
      count={data?.pagination.total_count}
      stats={<TicketStats />}
      tableClassName="min-w-3xl"
      loading={loading}
      error={error && <p>Your tickets couldn&apos;t be loaded.</p>}
      empty={
        data?.tickets.length === 0 &&
        (guildId || ticketType
          ? "No tickets match these filters."
          : "You have no tickets.")
      }
      pagination={data?.pagination}
      onPage={(p) => update({ page: String(p) })}
    >
      <TicketTable
        items={data?.tickets ?? []}
        servers={overview?.servers ?? []}
        guildId={guildId}
        ticketType={ticketType}
        ticketTypes={ticketTypes}
        onChange={update}
      />
    </TablePage>
  );
}
