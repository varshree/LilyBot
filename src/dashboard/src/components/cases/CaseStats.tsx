import { ChevronDown, Gavel } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useCaseStats } from "@/hooks/useCaseStats";
import { CASE_TYPES } from "./caseTypes";

export function CaseStats() {
  const { data, error } = useCaseStats();
  const [open, setOpen] = useState(false);

  function tile(
    key: string | null,
    label: string,
    icon: ReactNode,
    tone: string,
  ) {
    return (
      <div
        key={key ?? "all"}
        className="flex items-center gap-3 rounded-lg border border-(--color-border) p-3"
      >
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}
        >
          {icon}
        </span>

        <span className="min-w-0">
          <span className="block text-xl leading-tight font-bold tabular-nums">
            {data ? (key ? (data.by_type[key] ?? 0) : data.total) : "–"}
          </span>
          <span className="block text-xs text-(--color-text-secondary)">
            {label}
          </span>
        </span>
      </div>
    );
  }

  const tiles = (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 2xl:grid-cols-8">
      {tile(
        null,
        "All cases",
        <Gavel className="size-5" aria-hidden />,
        "bg-(--color-accent-light) text-(--color-primary)",
      )}

      {Object.entries(CASE_TYPES).map(([key, { label, icon: Icon, tone }]) =>
        tile(key, label, <Icon className="size-5" aria-hidden />, tone),
      )}
    </div>
  );

  return (
    <Card
      aria-label="Case stats"
      className="gap-2 border-(--color-border) p-3 shadow-none"
    >
      <Collapsible open={open} onOpenChange={setOpen} className="sm:hidden">
        <CollapsibleTrigger className="group flex w-full cursor-pointer items-center justify-between gap-2 p-1 text-sm font-semibold">
          <span>Case stats</span>
          <ChevronDown
            className="size-4 transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none"
            aria-hidden
          />
        </CollapsibleTrigger>

        <CollapsibleContent className="pt-2">{tiles}</CollapsibleContent>
      </Collapsible>

      <div className="hidden sm:block">{tiles}</div>

      {error && (
        <p role="alert" className="px-2 text-sm">
          Stats couldn't be loaded.
        </p>
      )}
    </Card>
  );
}
