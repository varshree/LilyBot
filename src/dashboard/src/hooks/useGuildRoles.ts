import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export type GuildRole = {
  id: string;
  name: string;
  position: number;
  icon?: string | null;
};

export function useGuildRoles(guildId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["guild-roles", guildId],
    queryFn: ({ signal }) =>
      apiGet<GuildRole[]>(`/guild/${guildId}/roles`, signal),
    enabled: !!guildId && enabled,
    staleTime: 60_000,
  });
}
