import { useEffect } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { HttpError, apiGet } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";

export type Period = "7d" | "30d" | "90d";
export type Change = {
  current: number;
  previous: number;
  difference: number;
  percentage_change: number | null;
  sentiment: "positive" | "negative" | "neutral";
};
type Side = {
  start: string;
  end: string;
  total_cases: number;
  unique_moderators: number;
  unique_targets: number;
  top_targets: { id: string; cases: number }[];
};
export type PeriodData = {
  current: Side;
  previous: Side;
  comparison: {
    total_cases: Change;
    unique_targets: Change;
    unique_moderators: Change;
    by_type: (Change & { type: string })[];
  };
  charts: {
    daily: {
      date: string;
      previous_date: string;
      current: number;
      previous: number;
      rolling_7d_avg: number | null;
      is_partial: boolean;
    }[];
    moderators: { moderator_id: string; current: number; previous: number }[];
  };
  insights: {
    most_common_action: {
      type: string;
      cases: number;
      percentage: number;
    } | null;
    average_cases_per_complete_day: number | null;
    peak: { cases: number; dates: string[] };
    trend: {
      direction: "increasing" | "decreasing" | "stable" | "insufficient_data";
    };
  };
};
export type User = {
  name?: string;
  username?: string;
  display_name?: string;
  avatar?: string | null;
  avatar_url?: string | null;
};
export type CaseOverview = {
  users: Record<string, User>;
  periods: Partial<Record<Period, PeriodData>>;
};

export function useCaseOverview(guildId: string | undefined, period: Period) {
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
