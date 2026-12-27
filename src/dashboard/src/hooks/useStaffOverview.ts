import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { HttpError, apiGet } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";

export type StaffEntry = {
  staff: {
    member: {
      user: {
        id: string;
        username: string | null;
        global_name: string | null;
        avatar_url: string | null;
        timezone: string | null;
      };
      prefix: string | null;
    };
    joined_on: string | null;
    on_loa: boolean;
    retired: boolean;
    responsibility: string | null;
    avatar_url: string | null;
  };
  timezone: string | null;
  strikes_count: number;
};

export type StaffGroup = {
  role_id: string;
  role_name: string | null;
  role_icon_url: string | null;
  priority: number;
  staff: StaffEntry[];
};

export type StaffOverviewData = {
  counts: { staff: { total: number; loa: number; active: number } };
  roles: StaffGroup[];
};

export function useStaffOverview(guildId: string | undefined) {
  const query = useQuery({
    queryKey: ["staff-overview", guildId],
    queryFn: ({ signal }) =>
      apiGet<StaffOverviewData>(`/guild/${guildId}/staff/all`, signal),
    enabled: !!guildId,
    staleTime: 60_000,
  });
  const unauthorized =
    query.error instanceof HttpError && query.error.status === 401;
  useEffect(() => {
    if (unauthorized) window.location.assign(LOGIN_URL);
  }, [unauthorized]);
  return query;
}
