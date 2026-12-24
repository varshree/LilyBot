import { Routes, Route } from "react-router";

import MainLayout from "./Layout";

import Home from "./pages/Home";
import Commands from "./pages/Commands";
import Modules from "./pages/Modules";
import Policies from "./pages/Policy";
import Overview from "./pages/Overview";
import CasesPage from "./pages/Cases";
import TicketsPage from "./pages/Tickets";
import DashboardLayout from "./pages/Dashboard";
import TicketDetailPage from "./pages/TicketDetail";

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
        <Route path="/commands" element={<Commands />} />
        <Route path="/modules" element={<Modules />} />
        <Route path="/policies" element={<Policies />} />
      </Route>
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<Overview />} />
        <Route path="settings" element={<WIP title="Settings" />} />

        <Route path="cases" element={<CasesPage />} />
        <Route path="tickets" element={<TicketsPage />} />
        <Route path="tickets/:ticketId" element={<TicketDetailPage />} />
        <Route path="applications" element={<WIP title="Applications" />} />

        <Route path="privacy" element={<WIP title="Privacy & Data" />} />
      </Route>
    </Routes>
  );
}
