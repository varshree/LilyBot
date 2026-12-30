import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { Channels, Option } from "./types";

const flatten = (data: Channels): Option[] => [
  ...data.uncategorized,
  ...data.categories.flatMap((c) => c.channels),
];

export function useGuildChannels(guildId: string) {
  return useQuery({
    queryKey: ["guild-channels", guildId],
    queryFn: ({ signal }) =>
      apiGet<Channels>(`/guild/${guildId}/channels`, signal),
    select: flatten,
    enabled: !!guildId,
    staleTime: 60_000,
  });
}

export function useGuildCategories(guildId: string) {
  return useQuery({
    queryKey: ["guild-categories", guildId],
    queryFn: ({ signal }) =>
      apiGet<Option[]>(`/guild/${guildId}/categories`, signal),
    enabled: !!guildId,
    staleTime: 60_000,
  });
}
