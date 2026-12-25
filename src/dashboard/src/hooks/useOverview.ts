import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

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
  const { data, isError, refetch } = useQuery({
    queryKey: ["overview"],
    queryFn: ({ signal }) => apiGet<Overview>("/dashboard/me/overview", signal),
  });

  return { data, error: isError && !data, retry: () => void refetch() };
}
