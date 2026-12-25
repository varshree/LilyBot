import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { Ticket } from "@/hooks/useTickets";

export function useTicket(id: string) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["tickets", "detail", id],
    queryFn: ({ signal }) =>
      apiGet<Ticket>(`/dashboard/me/tickets/${encodeURIComponent(id)}`, signal),
  });

  return { data, error: isError && !data, loading: isPending };
}
