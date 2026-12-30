import { useParams } from "react-router";
import Button from "@/components/button/Button";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { Skeleton } from "@/components/ui/skeleton";
import { PanelDesign } from "@/components/tickets/TicketsDesign";
import { PanelSections } from "@/components/tickets/TicketsSection";
import { DiscordText } from "@/components/tickets/TicketShared";
import { useTicketQuery } from "@/hooks/useTickets";
import type { Panel } from "@/hooks/types";

export default function TicketPanelPage() {
  const { guildId = "", viewId = "" } = useParams();
  const panel = useTicketQuery<Panel>(guildId, `ticket/panels/${viewId}`);

  return (
    <main className="mx-auto grid w-full max-w-4xl grid-cols-[minmax(0,1fr)] gap-6 p-4 md:p-6">
      <header className="flex min-w-0 items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          href={`/dashboard/guilds/${guildId}/ticket`}
        >
          <ArrowLeftIcon />
          <span className="sr-only">Back to panels</span>
        </Button>
        <h1 className="min-w-0 truncate text-2xl font-semibold">
          {panel.isLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : (
            <DiscordText text={panel.data?.title || "Ticket panel"} />
          )}
        </h1>
      </header>
      <PanelDesign guildId={guildId} viewId={viewId} />
      <PanelSections guildId={guildId} viewId={viewId} />
    </main>
  );
}
