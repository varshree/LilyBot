import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { HttpError, apiGet } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";
import type {
  StaffOverviewData,
  StaffProfileData,
  StaffQuotaData,
  StaffInfractionsResponse,
  ModStatsData,
} from "./types";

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

export function useStaffMember(guildId: string, userId: string) {
  return useQuery({
    queryKey: ["staff-member", guildId, userId],
    queryFn: ({ signal }) =>
      apiGet<StaffProfileData>(`/guild/${guildId}/staff/${userId}`, signal),
    staleTime: 60_000,
  });
}

export function useStaffQuota(guildId: string, userId: string) {
  return useQuery({
    queryKey: ["staff-quota", guildId, userId],
    queryFn: ({ signal }) =>
      apiGet<StaffQuotaData>(
        `/guild/${guildId}/staff/${userId}/quota?history_limit=10`,
        signal,
      ),
    staleTime: 60_000,
  });
}

export function useStaffInfractions(
  guildId: string,
  userId: string,
  page = 1,
  pageSize = 10,
) {
  return useQuery({
    queryKey: ["staff-infractions", guildId, userId, page, pageSize],
    queryFn: ({ signal }) =>
      apiGet<StaffInfractionsResponse>(
        `/guild/${guildId}/staff/${userId}/infractions?page=${page}&page_size=${pageSize}`,
        signal,
      ),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === guildId &&
      previousQuery?.queryKey[2] === userId
        ? previous
        : undefined,
    staleTime: 60_000,
  });
}

export function useStaffModStats(guildId: string, userId: string) {
  return useQuery({
    queryKey: ["staff-mod-stats", guildId, userId],
    queryFn: ({ signal }) =>
      apiGet<ModStatsData>(`/guild/${guildId}/staff/${userId}/ms`, signal),
    staleTime: 60_000,
  });
}
