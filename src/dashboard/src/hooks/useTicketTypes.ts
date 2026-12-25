import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export function useTicketTypes() {
  const { data } = useQuery({
    queryKey: ["tickets", "types"],
    queryFn: ({ signal }) =>
      apiGet<{ types: string[] }>("/dashboard/me/tickets/types", signal),
  });

  return data?.types ?? [];
}
