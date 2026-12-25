import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export type TicketStatsData = {
  total: number;
  by_type: Record<string, number>;
};

export function useTicketStats() {
  const { data, isError } = useQuery({
    queryKey: ["tickets", "stats"],
    queryFn: ({ signal }) =>
      apiGet<TicketStatsData>("/dashboard/me/tickets/stats", signal),
  });

  return { data, error: isError && !data };
}
