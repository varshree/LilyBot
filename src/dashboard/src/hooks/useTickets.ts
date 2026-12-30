import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, API_URL } from "@/lib/api";
import type { TicketQuery, TicketsResponse } from "./types";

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

export function useTicketQuery<T>(guildId: string, path: string) {
  return useQuery({
    queryKey: ["tickets", guildId, path],
    queryFn: ({ signal }) =>
      apiGet<T>(
        path === "ticket/types" || path === "ticket/modes"
          ? `/guild/${path}?guild_id=${guildId}`
          : `/guild/${guildId}/${path}`,
        signal,
      ),
    staleTime: 60_000,
  });
}

type Save = { method: "POST" | "PUT" | "DELETE"; path: string; body?: unknown };

export function useTicketSave(guildId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ method, path, body }: Save) => {
      const res = await fetch(`${API_URL}/guild/${guildId}/${path}`, {
        method,
        credentials: "include",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data =
        res.status === 204 ? null : await res.json().catch(() => null);
      if (!res.ok)
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : "Couldn't save. Check the values and try again.",
        );
      return data as { id?: string; warning?: string | null } | null;
    },
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["tickets", guildId] }),
  });
}
