import { useEffect, useState } from "react";

const API_URL = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;

export type CaseStatsData = { total: number; by_type: Record<string, number> };

export function useCaseStats() {
  const [data, setData] = useState<CaseStatsData>();
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/dashboard/me/cases/stats`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });

    return () => controller.abort();
  }, []);

  return { data, error };
}
