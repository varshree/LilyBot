import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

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
