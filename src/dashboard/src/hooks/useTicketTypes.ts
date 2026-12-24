import { useEffect, useState } from "react";

const API_URL = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;

export function useTicketTypes() {
  const [types, setTypes] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/dashboard/me/tickets/types`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { types: string[] }) => setTypes(data.types))
      .catch(() => {});

    return () => controller.abort();
  }, []);

  return types;
}
