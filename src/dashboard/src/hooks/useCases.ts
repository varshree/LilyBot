import { useCallback, useEffect, useState } from "react";

const API_URL = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;

export type Case = {
  id: number | string;
  guild: { id: string; name: string; icon_url: string | null };
  case_type: string;
  reason: string | null;
  timestamp: number | string | null;
  created_at: string | null;
};

export type CasesResponse = {
  cases: Case[];
  pagination: {
    page: number;
    page_size: number;
    total_count: number;
    max_page: number;
    has_prev: boolean;
    has_next: boolean;
  };
};

export type CaseQuery = {
  page: number;
  guildId: string | null;
  caseType: string | null;
};

export function useCases({ page, guildId, caseType }: CaseQuery) {
  const [result, setResult] = useState<{ url: string; data?: CasesResponse }>();
  const [attempt, setAttempt] = useState(0);

  const params = new URLSearchParams({ page: String(page) });
  if (guildId) params.set("guild_id", guildId);
  if (caseType) params.set("case_type", caseType);
  const url = `${API_URL}/dashboard/me/cases?${params}`;

  useEffect(() => {
    const controller = new AbortController();

    fetch(url, { credentials: "include", signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: CasesResponse) => setResult({ url, data }))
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
