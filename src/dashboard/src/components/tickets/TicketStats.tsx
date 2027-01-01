import { TicketIcon } from "@phosphor-icons/react";
import { StatsDialog } from "@/components/data-table/StatsDialog";
import { useTicketStats } from "@/hooks/useTicketStats";

export function TicketStats() {
  const { data, error } = useTicketStats();

  return (
    <StatsDialog
      title="Ticket stats"
      error={error}
      stats={Object.entries(data?.by_type ?? {}).map(([label, count]) => ({
        key: label,
        label,
        value: count,
        icon: <TicketIcon className="size-5" aria-hidden />,
      }))}
    />
  );
}
