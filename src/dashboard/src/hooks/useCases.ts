import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { CaseQuery, CasesResponse } from "./types";

export function useCases({ page, guildId, caseType }: CaseQuery) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["cases", "list", { page, guildId, caseType }],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ page: String(page) });
      if (guildId) params.set("guild_id", guildId);
      if (caseType) params.set("case_type", caseType);
      return apiGet<CasesResponse>(`/dashboard/me/cases?${params}`, signal);
    },
  });

  return {
    data,
    error: isError && !data,
    loading: isPending,
    retry: () => void refetch(),
  };
}
