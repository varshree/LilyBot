import { useEffect, useState } from "react";
import type { Ticket } from "@/hooks/useTickets";

const API_URL = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;

export function useTicket(id: string) {
  const [result, setResult] = useState<{ id: string; data?: Ticket }>();

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/dashboard/me/tickets/${encodeURIComponent(id)}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: Ticket) => setResult({ id, data }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ id });
      });

    return () => controller.abort();
  }, [id]);

  const current = result?.id === id ? result : undefined;

  return {
    data: current?.data,
    error: current !== undefined && !current.data,
    loading: current === undefined,
  };
}
