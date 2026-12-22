import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "";

export const LOGIN_URL = `${API_URL}/auth/discord/login`;

export type User = {
  id: string;
  username: string;
  global_name: string | null;
  avatar_url: string;
};

export function useAuth() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/auth/me`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(setUser)
      .catch(() => {
        if (!controller.signal.aborted) setUser(null);
      });

    return () => controller.abort();
  }, []);

  const logout = async () => {
    try {
      const res = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (res.ok) setUser(null);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return { user, logout };
}
