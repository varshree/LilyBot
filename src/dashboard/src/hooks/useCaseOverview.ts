import { useEffect } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { HttpError, apiGet } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";
import type { CaseOverview, CaseWindow } from "./types";

export function useCaseOverview(
  guildId: string | undefined,
  period: CaseWindow,
) {
  const query = useQuery({
    queryKey: ["case-overview", guildId, period],
    queryFn: ({ signal }) =>
      apiGet<CaseOverview>(
        `/guild/${guildId}/case/overview?period=${period}`,
        signal,
      ),
    enabled: !!guildId,
    placeholderData: keepPreviousData,
  });
  const unauthorized =
    query.error instanceof HttpError && query.error.status === 401;
  useEffect(() => {
    if (unauthorized) window.location.assign(LOGIN_URL);
  }, [unauthorized]);
  return query;
}
