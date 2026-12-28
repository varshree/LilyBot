import { Outlet, useParams } from "react-router";
import { useEffect } from "react";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

import { useDashboard } from "@/hooks/useDashboard";
import DashboardSidebar from "@/components/sidebar/Sidebar";

export default function DashboardLayout() {
  const { guildId } = useParams();
  const dashboard = useDashboard(guildId);

  useEffect(() => {
    document.body.classList.add("dashboard");
    return () => document.body.classList.remove("dashboard");
  }, []);

  if (!dashboard) return null;
  const { data: sections, guild, isLoading, error } = dashboard;

  if (isLoading) return <p className="p-6">Loading dashboard…</p>;

  if (error || !sections)
    return (
      <p className="p-6">Couldn’t load the dashboard. Refresh to try again.</p>
    );

  return (
    <SidebarProvider>
      <DashboardSidebar sections={sections} guild={guild} />
      <SidebarInset>
        <header className="flex items-center gap-3 p-3">
          <SidebarTrigger />
          {guild && (
            <div className="flex items-center gap-2 md:hidden">
              {guild.icon_url && (
                <img
                  src={guild.icon_url}
                  alt={guild.name}
                  className="size-8 rounded-full"
                />
              )}
              <span className="font-medium">{guild.name}</span>
            </div>
          )}
        </header>

        <div className="px-6 pb-6">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
