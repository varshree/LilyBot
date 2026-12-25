import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export type CaseStatsData = { total: number; by_type: Record<string, number> };

export function useCaseStats() {
  const { data, isError } = useQuery({
    queryKey: ["cases", "stats"],
    queryFn: ({ signal }) =>
      apiGet<CaseStatsData>("/dashboard/me/cases/stats", signal),
  });

  return { data, error: isError && !data };
}
