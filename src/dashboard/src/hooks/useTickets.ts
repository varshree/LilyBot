import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { CasesResponse } from "@/hooks/useCases";

export type Ticket = {
  id: string;
  guild: { id: string; name: string; icon_url: string | null };
  ticket_type: string;
  reason: string | null;
  timestamp: string | null;
};

export type TicketsResponse = {
  tickets: Ticket[];
  pagination: CasesResponse["pagination"];
};

export type TicketQuery = {
  page: number;
  guildId: string | null;
  ticketType: string | null;
};

export function useTickets({ page, guildId, ticketType }: TicketQuery) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["tickets", "list", { page, guildId, ticketType }],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ page: String(page) });
      if (guildId) params.set("guild_id", guildId);
      if (ticketType) params.set("ticket_type", ticketType);
      return apiGet<TicketsResponse>(`/dashboard/me/tickets?${params}`, signal);
    },
  });

  return {
    data,
    error: isError && !data,
    loading: isPending,
    retry: () => void refetch(),
  };
}
