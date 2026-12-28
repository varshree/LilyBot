import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { TypeStats } from "./types";

export function useTicketStats() {
  const { data, isError } = useQuery({
    queryKey: ["tickets", "stats"],
    queryFn: ({ signal }) =>
      apiGet<TypeStats>("/dashboard/me/tickets/stats", signal),
  });

  return { data, error: isError && !data };
}
