import type {
  DiscordUserRef,
  Pagination,
  Progress,
  QuotaPeriod,
  RoleRef,
} from "./common";

export type FlatRole = {
  role_id: string;
  role_name: string | null;
  role_icon_url: string | null;
};

export type StaffUser = DiscordUserRef & { timezone: string | null };

export type StaffRecord = {
  member: { user: StaffUser; prefix: string | null };
  joined_on: string | null;
  on_loa: boolean;
  retired: boolean;
  responsibility: string | null;
  avatar_url: string | null;
};

export type StaffEntry = {
  staff: StaffRecord;
  timezone: string | null;
  strikes_count: number;
};

export type StaffGroup = FlatRole & {
  priority: number;
  staff: StaffEntry[];
};

export type StaffOverviewData = {
  counts: { staff: { total: number; loa: number; active: number } };
  roles: StaffGroup[];
};

export type StaffProfileData = {
  staff: StaffRecord & {
    member: {
      user: StaffUser & {
        avatar_decoration_url: string | null;
        banner_url: string | null;
      };
    };
  };
  timezone: string | null;
  role_ids: RoleRef[];
  permissions: {
    infraction_show: boolean;
    mod_stats: boolean;
    quota_history: boolean;
  };
};

export type StaffRank = {
  id: string;
  name: string;
  icon: string | null;
};

export type QuotaEvaluation = {
  quota: { id: number; check_by: QuotaPeriod | null; role: FlatRole };
  messages: Progress;
  mod_stats: Progress;
  progress: number;
  passed: boolean | null;
  failed_reasons: string[];
};

export type QuotaHistoryEntry = {
  id: number;
  quota_id: number;
  role: FlatRole | null;
  period: QuotaPeriod | null;
  status: string;
  recorded_at: string | null;
};

export type StaffQuotaData = {
  staff_id: string;
  status: "retired" | "on_loa" | "no_quota" | "pass" | "fail";
  evaluations: QuotaEvaluation[];
  history: QuotaHistoryEntry[];
};

export type RankUpdate = {
  id: number | string;
  staff: DiscordUserRef;
  updated_by: DiscordUserRef;
  update_type: "promotion" | "demotion";
  old_role: RoleRef | null;
  new_role: RoleRef | null;
  reason: string | null;
  timestamp: string | null;
};

export type HistoryFilters = {
  staff_id: string | null;
  updated_by: string | null;
  update_type: string | null;
  old_role_id: string | null;
  new_role_id: string | null;
};

export type RankHistoryResponse = Pagination & { items: RankUpdate[] };

export type StaffInfraction = {
  id: number;
  issued_to: DiscordUserRef;
  issued_by: DiscordUserRef | null;
  reason: string | null;
  type: string;
  date: string | null;
  expiry_date: string | null;
  is_expired: boolean;
};

export type StaffInfractionsResponse = Pagination & {
  items: StaffInfraction[];
  can_view_issuer: boolean;
  summary?: {
    active: number;
    expired: number;
    by_type: Record<string, number>;
  };
};

export type ModPeriod = "day" | "week" | "month";
export type ModRange = "today" | "week" | "month" | "total";

export type ModPoint = {
  label: string;
  current: number | null;
  previous: number | null;
};

export type ModStatsData = {
  total_logs: number;
  by_type: Record<string, Record<ModRange, number>>;
  graphs: {
    periods: Record<
      ModPeriod,
      {
        current_total: number;
        previous_total: number;
        change_pct: number | null;
        by_type: Record<string, { points: ModPoint[] }>;
      }
    >;
  };
};
