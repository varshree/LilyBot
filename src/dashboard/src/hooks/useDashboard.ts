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

export function useDashboard(guildId?: string) {
  const { data, error } = useQuery({
    queryKey: ["dashboard", guildId ?? "me"],
    queryFn: ({ signal }) =>
      apiGet<NavSection[]>(
        guildId ? `/dashboard/guilds/${guildId}` : "/dashboard/me",
        signal,
      ),
  });

  const unauthorized = error instanceof HttpError && error.status === 401;

  useEffect(() => {
    if (unauthorized) window.location.assign(LOGIN_URL);
  }, [unauthorized]);

  if (unauthorized) return undefined;
  return data ?? (error ? null : undefined);
}
