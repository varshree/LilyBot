import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HttpError, apiGet, apiPost } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";

export type StaffRank = {
  id: string;
  name: string;
  icon: string | null;
};

const ranksKey = (guildId?: string) => ["staff-ranks", guildId];

export function useStaffRanks(guildId: string | undefined) {
  const query = useQuery({
    queryKey: ranksKey(guildId),
    queryFn: ({ signal }) =>
      apiGet<StaffRank[]>(`/guild/${guildId}/staff/ranks`, signal),
    enabled: !!guildId,
  });
  const unauthorized =
    query.error instanceof HttpError && query.error.status === 401;
  useEffect(() => {
    if (unauthorized) window.location.assign(LOGIN_URL);
  }, [unauthorized]);
  return query;
}

export function useSaveStaffRanks(guildId: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (ranks: StaffRank[]) =>
      apiPost(
        `/guild/${guildId}/staff/ranks`,
        ranks.map((r) => r.id),
      ),
    onSuccess: async (_, ranks) => {
      await client.cancelQueries({ queryKey: ranksKey(guildId) });
      client.setQueryData(ranksKey(guildId), ranks);
      client.invalidateQueries({ queryKey: ranksKey(guildId) });
      client.invalidateQueries({ queryKey: ["staff-overview", guildId] });
    },
  });
}
