import type { DiscordUserRef, GuildRef, Pagination } from "./common";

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

export type Metric = {
  value: number;
  change: number;
  percentage_change: number | null;
};

type Delta = Omit<Metric, "value">;

export type CaseDailyPoint = {
  date: string;
  cases: number;
  unique_targets: number;
  unique_moderators: number;
};

export type CaseTypeRow = Delta & {
  type: string;
  cases: number;
  percentage: number;
};

export type CasePeriodData = {
  summary: {
    total_cases: Metric;
    unique_targets: Metric;
    unique_moderators: Metric;
  };
  daily: CaseDailyPoint[];
  by_type: CaseTypeRow[];
  moderators: (Delta & { moderator_id: string; cases: number })[];
  top_targets: { id: string; cases: number }[];
  insights: {
    most_common_action: CaseTypeRow | null;
    average_cases_per_complete_day: number | null;
    peak: { cases: number; dates: string[] };
    trend: { direction: TrendDirection };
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
