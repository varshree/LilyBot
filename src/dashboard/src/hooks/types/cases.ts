import type { Change, DiscordUserRef, GuildRef, Pagination } from "./common";

export type Case = {
  id: number | string;
  guild: GuildRef;
  case_type: string;
  reason: string | null;
  timestamp: number | string | null;
  created_at: string | null;
};

export type CaseQuery = {
  page: number;
  guildId: string | null;
  caseType: string | null;
};

export type GuildCaseQuery = {
  guildId: string;
  page: number;
  caseType: string | null;
  userId: string | null;
  moderatorId: string | null;
};

export type GuildCase = Case & {
  target_user: DiscordUserRef;
  moderator: DiscordUserRef;
};

export type CasesResponse = { cases: Case[]; pagination: Pagination };
export type GuildCasesResponse = { cases: GuildCase[]; pagination: Pagination };

export type CaseWindow = "7d" | "30d" | "90d";

export type CaseWindowSide = {
  start: string;
  end: string;
  total_cases: number;
  unique_moderators: number;
  unique_targets: number;
  top_targets: { id: string; cases: number }[];
};

export type CaseDailyPoint = {
  date: string;
  previous_date: string;
  current: number;
  previous: number;
  rolling_7d_avg: number | null;
  is_partial: boolean;
  unique_targets: number;
  previous_unique_targets: number;
  unique_moderators: number;
  previous_unique_moderators: number;
};

export type CasePeriodData = {
  current: CaseWindowSide;
  previous: CaseWindowSide;
  comparison: {
    total_cases: Change;
    unique_targets: Change;
    unique_moderators: Change;
    by_type: (Change & { type: string })[];
  };
  charts: {
    daily: CaseDailyPoint[];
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
      direction: TrendDirection;
    };
  };
};

export type CaseOverview = {
  users: Record<string, DiscordUserRef>;
  periods: Partial<Record<CaseWindow, CasePeriodData>>;
};

export type TrendDirection =
  | "increasing"
  | "decreasing"
  | "stable"
  | "insufficient_data";
