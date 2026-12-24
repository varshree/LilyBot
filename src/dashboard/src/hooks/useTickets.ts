import { useCallback, useEffect, useState } from "react";
import type { CasesResponse } from "@/hooks/useCases";

const API_URL = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;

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
  const [result, setResult] = useState<{
    url: string;
    data?: TicketsResponse;
  }>();
  const [attempt, setAttempt] = useState(0);

  const params = new URLSearchParams({ page: String(page) });
  if (guildId) params.set("guild_id", guildId);
  if (ticketType) params.set("ticket_type", ticketType);
  const url = `${API_URL}/dashboard/me/tickets?${params}`;

  useEffect(() => {
    const controller = new AbortController();

    fetch(url, { credentials: "include", signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: TicketsResponse) => setResult({ url, data }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ url });
      });

    return () => controller.abort();
  }, [url, attempt]);

  const retry = useCallback(() => {
    setResult(undefined);
    setAttempt((n) => n + 1);
  }, []);

  const current = result?.url === url ? result : undefined;

  return {
    data: current?.data,
    error: current !== undefined && !current.data,
    loading: current === undefined,
    retry,
  };
}
