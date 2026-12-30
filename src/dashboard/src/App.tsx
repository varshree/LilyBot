import { lazy, Suspense, type ReactNode } from "react";
import { Routes, Route } from "react-router";

import MainLayout from "./Layout";
import Home from "./pages/public/Home/Home";
import { Skeleton } from "@/components/ui/skeleton";

function PageSkeleton() {
  return (
    <div
      className="w-full space-y-6 p-6"
      role="status"
      aria-label="Loading page"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div
      className="w-full space-y-4 p-6"
      role="status"
      aria-label="Loading list"
    >
      <div className="flex justify-between gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-28" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div
      className="grid w-full gap-6 p-6 lg:grid-cols-[1fr_18rem]"
      role="status"
      aria-label="Loading ticket"
    >
      <div className="space-y-6">
        <Skeleton className="h-8 w-64 max-w-full" />
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

function DashboardShellSkeleton() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-64 shrink-0 space-y-3 border-r p-4 md:block">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
      <div className="flex-1">
        <PageSkeleton />
      </div>
    </div>
  );
}

const Commands = lazy(() => import("./pages/public/Commands/Commands"));
const Modules = lazy(() => import("./pages/public/Modules/Modules"));
const Policies = lazy(() => import("./pages/public/Policies/Policy"));
const DashboardLayout = lazy(() => import("./pages/dashboard/Dashboard"));
const Overview = lazy(() => import("./pages/dashboard/overview/Overview"));
const CasesPage = lazy(() => import("./pages/dashboard/moderation/Cases"));
const TicketsPage = lazy(() => import("./pages/dashboard/tickets/Tickets"));
const TicketDetailPage = lazy(
  () => import("./pages/dashboard/tickets/TicketDetail"),
);
const CaseOverview = lazy(
  () => import("./pages/dashboard/moderation/CaseOverview"),
);
const StaffOverview = lazy(
  () => import("./pages/dashboard/staff/StaffOverview"),
);
const StaffRanks = lazy(() => import("./pages/dashboard/staff/StaffRanks"));
const RankHistory = lazy(() => import("./pages/dashboard/staff/RankHistory"));
const Quotas = lazy(() => import("./pages/dashboard/staff/Quotas"));
const GuildCases = lazy(
  () => import("./pages/dashboard/moderation/GuildCases"),
);
const CommandPermissions = lazy(
  () => import("./pages/dashboard/CommandPermissions"),
);

const TicketPanelPage = lazy(
  () => import("./pages/dashboard/tickets/TicketConfigure"),
);
const TicketPanels = lazy(
  () => import("./pages/dashboard/tickets/TicketPanels"),
);

const load = (key: string, page: ReactNode, fallback = <PageSkeleton />) => (
  <Suspense key={key} fallback={fallback}>
    {page}
  </Suspense>
);

const WIP = ({ title }: { title: string }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-2">
    <span className="text-sm font-medium">{title}</span>
    <span className="text-sm text-muted-foreground">Work in progress</span>
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/commands" element={load("commands", <Commands />)} />
        <Route path="/modules" element={load("modules", <Modules />)} />
        <Route path="/policies" element={load("policies", <Policies />)} />
      </Route>

      <Route
        path="/dashboard"
        element={
          <Suspense fallback={<DashboardShellSkeleton />}>
            <DashboardLayout />
          </Suspense>
        }
      >
        <Route index element={load("overview", <Overview />)} />
        <Route path="settings" element={<WIP title="Settings" />} />

        <Route
          path="cases"
          element={load("cases", <CasesPage />, <TableSkeleton />)}
        />

        <Route
          path="tickets"
          element={load("tickets", <TicketsPage />, <TableSkeleton />)}
        />

        <Route
          path="tickets/:ticketId"
          element={load("ticket", <TicketDetailPage />, <DetailSkeleton />)}
        />

        <Route path="applications" element={<WIP title="Applications" />} />
        <Route path="privacy" element={<WIP title="Privacy & Data" />} />

        <Route path="guilds/:guildId">
          <Route index element={<WIP title="Server Overview" />} />

          <Route path="cases" element={load("guild_cases", <GuildCases />)} />
          <Route path="ticket">
            <Route index element={load("ticket_panels", <TicketPanels />)} />
            <Route
              path=":viewId"
              element={load("ticket_panel_page", <TicketPanelPage />)}
            />
          </Route>

          <Route
            path="moderation"
            element={load("moderation", <CaseOverview />)}
          />

          <Route path="staff">
            <Route index element={load("staff_overview", <StaffOverview />)} />

            <Route path="ranks" element={load("staff_ranks", <StaffRanks />)} />
            <Route
              path="ranks/history"
              element={load("rank_history", <RankHistory />, <TableSkeleton />)}
            />
            <Route path="quota" element={load("quotas", <Quotas />)} />
          </Route>
          <Route
            path="permissions"
            element={load("permissions", <CommandPermissions />)}
          />

          <Route path="*" element={<WIP title="Coming soon" />} />
        </Route>

        <Route path="*" element={<WIP title="Coming soon" />} />
      </Route>
    </Routes>
  );
}
