import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { GuildRole } from "./types";

export function useGuildRoles(guildId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["guild-roles", guildId],
    queryFn: ({ signal }) =>
      apiGet<GuildRole[]>(`/guild/${guildId}/roles`, signal),
    enabled: !!guildId && enabled,
    staleTime: 60_000,
  });
}
