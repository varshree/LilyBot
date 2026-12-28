import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { GuildCaseQuery, GuildCasesResponse } from "./types";

export function useGuildCases(query: GuildCaseQuery) {
  const { guildId, page, caseType, userId, moderatorId } = query;
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["cases", "guild", query],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ page: String(page) });
      if (caseType) params.set("case_type", caseType);
      if (userId) params.set("user_id", userId);
      if (moderatorId) params.set("moderator_id", moderatorId);
      return apiGet<GuildCasesResponse>(
        `/guild/${guildId}/case?${params}`,
        signal,
      );
    },
  });

  return {
    data,
    error: isError && !data,
    loading: isPending,
    retry: () => void refetch(),
  };
}
