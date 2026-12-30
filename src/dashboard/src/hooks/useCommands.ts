import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type {
  CommandCategory,
  BotCommand,
  CommandRoles,
  RoleChange,
} from "./types";

export function useCommands(filters: string[] = []) {
  return useQuery({
    queryKey: ["bot-commands"],
    queryFn: ({ signal }) =>
      apiGet<{ categories: Record<string, BotCommand[]> }>(
        "/bot/commands",
        signal,
      ),
    staleTime: 5 * 60_000,
    select: (data): CommandCategory[] =>
      Object.entries(data.categories)
        .filter(
          ([id]) =>
            !filters.length ||
            filters.some((f) => id === f || id.startsWith(`${f}.`)),
        )
        .map(([id, list]) => ({
          id,
          commands: list.map((c) => ({ ...c, key: c.name })),
        })),
  });
}

export function useCommandRoles(guildId: string | undefined) {
  const client = useQueryClient();
  const queryKey = ["command-roles", guildId];
  const url = `/guild/${guildId}/permissions`;

  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => apiGet<CommandRoles>(url, signal),
    enabled: !!guildId,
  });

  const mutation = useMutation({
    mutationFn: async (change: RoleChange) => {
      const res = await fetch(`/api${url}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(
          typeof body?.detail === "string"
            ? body.detail
            : `Save failed (${res.status})`,
        );
      }
    },
    onSettled: () => client.invalidateQueries({ queryKey }),
  });

  return { ...query, save: mutation.mutateAsync, isSaving: mutation.isPending };
}
