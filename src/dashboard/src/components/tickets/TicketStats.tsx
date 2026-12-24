import { ChevronDown, Ticket } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useTicketStats } from "@/hooks/useTicketStats";

export function TicketStats() {
  const { data, error } = useTicketStats();
  const [open, setOpen] = useState(false);

  const stats = Object.entries(data?.by_type ?? {});

  const tiles = (
    <div className="grid max-h-[30svh] grid-cols-4 gap-1.5 overflow-y-auto sm:gap-2 2xl:grid-cols-8">
      {stats.map(([label, count]) => (
        <div
          key={label}
          className="flex min-w-0 flex-col items-center gap-1 rounded-lg border border-(--color-border) p-1.5 text-center sm:flex-row sm:gap-3 sm:border-0 sm:bg-(--color-surface) sm:p-3 sm:text-left"
        >
          <span className="grid size-8 shrink-0 sm:size-10 place-items-center rounded-lg bg-(--color-accent-light) text-(--color-primary)">
            <Ticket className="size-5" aria-hidden />
          </span>

          <span className="min-w-0">
            <span className="block text-base leading-tight font-bold sm:text-xl tabular-nums">
              {count}
            </span>
            <span className="block text-[0.625rem] leading-tight break-words sm:text-xs text-(--color-text-secondary)">
              {label}
            </span>
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <Card
      aria-label="Ticket stats"
      className="shrink-0 gap-2 border-(--color-border) p-3 shadow-none max-sm:p-2 sm:border-0 sm:bg-transparent sm:p-0 sm:ring-0"
    >
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className="group flex w-full cursor-pointer items-center justify-between gap-2 p-1 text-sm font-semibold">
          <span>Ticket stats</span>
          <ChevronDown
            className="size-4 transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none"
            aria-hidden
          />
        </CollapsibleTrigger>

        <CollapsibleContent className="pt-2">{tiles}</CollapsibleContent>
      </Collapsible>

      {error && (
        <p role="alert" className="px-2 text-sm">
          Stats couldn't be loaded.
        </p>
      )}
    </Card>
  );
}
