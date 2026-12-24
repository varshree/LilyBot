import { useEffect, useState } from "react";
import type { IconName } from "lucide-react/dynamic";
import { LOGIN_URL } from "./useAuth";

const API_URL = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;
export type NavLeaf = {
  id: string;
  label: string;
  icon: IconName;
  path: string;
};

export type NavItem = Omit<NavLeaf, "path"> & {
  path: string | null;
  children: NavLeaf[];
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export function useDashboard() {
  const [sections, setSections] = useState<NavSection[] | null | undefined>(
    undefined,
  );

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/dashboard/me`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => {
        if (res.status === 401) {
          window.location.assign(LOGIN_URL);
          return undefined;
        }
        if (!res.ok) throw new Error(`Dashboard request failed: ${res.status}`);
        return res.json();
      })
      .then(setSections)
      .catch(() => {
        if (!controller.signal.aborted) setSections(null);
      });

    return () => controller.abort();
  }, []);

  return sections;
}
