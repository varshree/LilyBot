import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { HttpError, apiGet } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";
import type { HistoryFilters, RankHistoryResponse } from "./types";

export function useRankHistory(
  guildId: string | undefined,
  page: number,
  filters: HistoryFilters,
) {
  const query = useQuery({
    queryKey: ["rank-history", guildId, page, filters],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({
        page: String(page),
        page_size: "10",
      });
      for (const [key, value] of Object.entries(filters))
        if (value) params.set(key, value);
      return apiGet<RankHistoryResponse>(
        `/guild/${guildId}/staff/ranks/history?${params}`,
        signal,
      );
    },
    enabled: !!guildId,
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === guildId ? previous : undefined,
  });
  const unauthorized =
    query.error instanceof HttpError && query.error.status === 401;
  useEffect(() => {
    if (unauthorized) window.location.assign(LOGIN_URL);
  }, [unauthorized]);
  return query;
}
