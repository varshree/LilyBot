import { ShapesIcon, TicketIcon } from "@phosphor-icons/react";
import { DataTable } from "@/components/data-table/DataTable";
import {
  DateCell,
  ReasonCell,
  ServerCell,
  Tag,
  ViewLink,
} from "@/components/data-table/cells";
import {
  SelectFilter,
  ServerFilter,
  type Server,
} from "@/components/data-table/filters";
import type { Ticket } from "@/hooks/types";

type Props = {
  items: Ticket[];
  servers: Server[];
  guildId: string | null;
  ticketType: string | null;
  ticketTypes: string[];
  onChange: (changes: Record<string, string | null>) => void;
};

export function TicketTable({
  items,
  servers,
  guildId,
  ticketType,
  ticketTypes,
  onChange,
}: Props) {
  return (
    <DataTable
      items={items}
      rowKey={(t) => t.id}
      columns={[
        {
          key: "server",
          width: "14rem",
          header: (
            <ServerFilter
              servers={servers}
              value={guildId}
              onChange={(guild) => onChange({ guild })}
            />
          ),
          cell: (t) => <ServerCell guild={t.guild} id={t.id} />,
        },
        {
          key: "type",
          width: "11rem",
          header: (
            <SelectFilter
              label="Type"
              all="All types"
              allIcon={<ShapesIcon className="size-4 shrink-0" aria-hidden />}
              value={ticketType}
              onChange={(type) => onChange({ type })}
              options={ticketTypes.map((type) => ({
                value: type,
                label: type,
                icon: <TicketIcon className="size-4 shrink-0" aria-hidden />,
              }))}
            />
          ),
          cell: (t) => (
            <Tag
              tone="bg-(--color-accent-light) text-(--color-primary) capitalize"
              icon={<TicketIcon className="size-3.5 shrink-0" aria-hidden />}
            >
              {t.ticket_type.replaceAll("_", " ")}
            </Tag>
          ),
        },
        {
          key: "reason",
          width: "minmax(0,1fr)",
          header: "Reason",
          cell: (t) => <ReasonCell reason={t.reason} />,
        },
        {
          key: "date",
          width: "8rem",
          header: "Date",
          cell: (t) => <DateCell value={t.timestamp} />,
        },
        {
          key: "view",
          width: "2.25rem",
          cell: (t) => (
            <ViewLink
              to={`/dashboard/tickets/${t.id}`}
              label={`View details for ticket ${t.id}`}
            />
          ),
        },
      ]}
    />
  );
}
