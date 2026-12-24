import { Outlet } from "react-router";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useEffect } from "react";

import { useDashboard } from "@/hooks/useDashboard";
import DashboardSidebar from "@/components/sidebar/Sidebar";

export default function DashboardLayout() {
  const sections = useDashboard();
  useEffect(() => {
    document.body.classList.add("dashboard");
    return () => document.body.classList.remove("dashboard");
  }, []);

  if (sections === undefined) return <p className="p-6">Loading dashboard…</p>;
  if (sections === null)
    return (
      <p className="p-6">Couldn’t load the dashboard. Refresh to try again.</p>
    );

  return (
    <SidebarProvider>
      <DashboardSidebar sections={sections} />
      <SidebarInset>
        <header className="p-3">
          <SidebarTrigger />
        </header>
        <div className="px-6 pb-6">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
