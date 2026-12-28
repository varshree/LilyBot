import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { Overview } from "./types";

export function useOverview() {
  const { data, isError, refetch } = useQuery({
    queryKey: ["overview"],
    queryFn: ({ signal }) => apiGet<Overview>("/dashboard/me/overview", signal),
  });

  return { data, error: isError && !data, retry: () => void refetch() };
}
