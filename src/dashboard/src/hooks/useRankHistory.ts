import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { HttpError, apiGet } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";

export type HistoryUser = {
  id: string;
  name?: string | null;
  avatar_url: string | null;
};
export type HistoryRole = {
  id: string;
  name: string;
  role_icon_url: string | null;
};
export type RankUpdate = {
  id: number | string;
  staff: HistoryUser;
  updated_by: HistoryUser;
  update_type: "promotion" | "demotion";
  old_role: HistoryRole | null;
  new_role: HistoryRole | null;
  reason: string | null;
  timestamp: string | null;
};
export type RankHistoryResponse = {
  items: RankUpdate[];
  page: number;
  page_size: number;
  total_count: number;
  max_page: number;
  has_prev: boolean;
  has_next: boolean;
};

export type HistoryFilters = {
  staff_id: string | null;
  updated_by: string | null;
  update_type: string | null;
  old_role_id: string | null;
  new_role_id: string | null;
};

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
