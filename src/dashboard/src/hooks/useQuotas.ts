import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HttpError, apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import { LOGIN_URL } from "./useAuth";
import type { Quota, QuotaChanges } from "./types";

function useLoginRedirect(error: unknown) {
  const unauthorized = error instanceof HttpError && error.status === 401;
  useEffect(() => {
    if (unauthorized) window.location.assign(LOGIN_URL);
  }, [unauthorized]);
}

export function useQuotas(guildId: string | undefined) {
  const query = useQuery({
    queryKey: ["quotas", guildId],
    queryFn: ({ signal }) => apiGet<Quota[]>(`/guild/${guildId}/quota`, signal),
    enabled: !!guildId,
  });
  useLoginRedirect(query.error);
  return query;
}

export function useQuota(guildId?: string, quotaId?: string) {
  const query = useQuery({
    queryKey: ["quotas", guildId, quotaId],
    queryFn: ({ signal }) =>
      apiGet<Quota>(`/guild/${guildId}/quota/${quotaId}`, signal),
    enabled: !!guildId && !!quotaId,
  });
  useLoginRedirect(query.error);
  return query;
}

export function useQuotaMutations(guildId: string) {
  const client = useQueryClient();
  const url = `/guild/${guildId}/quota`;
  const onSuccess = () =>
    client.invalidateQueries({ queryKey: ["quotas", guildId] });

  return {
    create: useMutation({
      mutationFn: (body: QuotaChanges & { role_id: string }) =>
        apiPost(url, body),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({ id, changes }: { id: number; changes: QuotaChanges }) =>
        apiPatch(`${url}/${id}`, changes),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (id: number) => apiDelete(`${url}/${id}`),
      onSuccess,
    }),
  };
}
