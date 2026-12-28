import { useQuery, useQueryClient } from "@tanstack/react-query";
import { API_URL, HttpError, apiGet } from "@/lib/api";
import { type User } from "./types/authUser";

export const LOGIN_URL = `${API_URL}/auth/discord/login`;

export function useAuth() {
  const queryClient = useQueryClient();

  const { data, isError } = useQuery({
    queryKey: ["me"],
    queryFn: async ({ signal }) => {
      try {
        return await apiGet<User>("/auth/me", signal);
      } catch (error) {
        if (error instanceof HttpError && error.status === 401) return null;
        throw error;
      }
    },
  });

  const logout = async () => {
    try {
      const res = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) return;

      await queryClient.cancelQueries();
      queryClient.setQueryData(["me"], null);
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const user = data !== undefined ? data : isError ? null : undefined;

  return { user, logout };
}
