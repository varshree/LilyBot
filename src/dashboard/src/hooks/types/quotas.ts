import type { QuotaPeriod, RoleRef } from "./common";

export const PERIODS: Record<QuotaPeriod, string> = {
  "1d": "Daily",
  "7d": "Weekly",
  "30d": "Monthly",
};

export type Quota = {
  id: number;
  guild_id: string;
  role: RoleRef;
  active: boolean;
  min_msg: number;
  min_ms: number;
  on_quota_passed: string | null;
  on_quota_failed: string | null;
  check_by: QuotaPeriod | null;
};

export type QuotaChanges = {
  min_msg?: number;
  min_ms?: number;
  check_by?: QuotaPeriod | null;
  on_quota_passed?: string | null;
  on_quota_failed?: string | null;
};
