import { useCallback, useEffect, useState } from "react";

const API_URL = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;

export type Server = {
  id: string;
  name: string;
  icon_url: string | null;
  member_count: number;
  prefix: string;
};

export type Notification = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  read: boolean;
};

export type ActivityItem = {
  id: string;
  type: "case" | "ticket" | "application" | "rank";
  title: string;
  server_name: string;
  created_at: string;
};

export type Team = {
  id: string;
  server: Server;
  role: string | null;
  icon_url: string | null;
};

export type Overview = {
  timezone: string | null;
  prefix: string | null;
  stats: {
    cases: number | null;
    tickets_opened: number | null;
    applications_taken: number | null;
    appeals_open: number | null;
    tickets_open: number | null;
    applications_pending: number | null;
  };
  servers: Server[];
  teams: Team[];
  notifications: Notification[];
  activity: ActivityItem[];
};

export function useOverview() {
  const [data, setData] = useState<Overview>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError(false);

    fetch(`${API_URL}/dashboard/me/overview`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });

    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { data, error, retry };
}
