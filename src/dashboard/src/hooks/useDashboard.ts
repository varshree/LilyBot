import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { IconName } from "lucide-react/dynamic";
import { HttpError, apiGet } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";

export type NavLeaf = {
  id: string;
  label: string;
  icon: IconName;
  path: string;
};

export type NavItem = Omit<NavLeaf, "path"> & {
  path: string | null;
  children: NavLeaf[];
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export type Guild = {
  id: string;
  name: string;
  icon_url: string | null;
  banner: string | null;
  member_count: number | null;
};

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
    queryFn: ({ signal }) => apiGet<Guild>(`/auth/guilds/${guildId}`, signal),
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
