import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { HttpError, apiGet } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";
import type { Guild, NavSection } from "./types";

export function useDashboard(guildId?: string) {
  const dashboard = useQuery({
    queryKey: ["dashboard", guildId ?? "me"],
    queryFn: ({ signal }) =>
      apiGet<NavSection[]>(
        guildId ? `/dashboard/guilds/${guildId}` : "/dashboard/me",
        signal,
      ),
  });

  const guild = useQuery({
    queryKey: ["guild", guildId],
    queryFn: ({ signal }) => apiGet<Guild>(`/guild/${guildId}`, signal),
    enabled: !!guildId,
  });

  const unauthorized = [dashboard.error, guild.error].some(
    (error) => error instanceof HttpError && error.status === 401,
  );

  useEffect(() => {
    if (unauthorized) window.location.assign(LOGIN_URL);
  }, [unauthorized]);

  if (unauthorized) return undefined;

  return {
    data: dashboard.data ?? (dashboard.error ? null : undefined),
    guild: guild.data,
    isLoading: dashboard.isLoading || (!!guildId && guild.isLoading),
    error: dashboard.error ?? guild.error,
  };
}
