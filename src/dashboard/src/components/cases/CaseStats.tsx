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
        className="flex min-w-0 flex-col items-center gap-1 rounded-lg border border-(--color-border) p-1.5 text-center sm:flex-row sm:gap-3 sm:border-0 sm:bg-(--color-surface) sm:p-3 sm:text-left"
      >
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg sm:size-10 ${tone}`}
        >
          {icon}
        </span>

        <span className="min-w-0">
          <span className="block text-base leading-tight font-bold sm:text-xl tabular-nums">
            {data ? (key ? (data.by_type[key] ?? 0) : data.total) : "–"}
          </span>
          <span className="block text-[0.625rem] leading-tight text-(--color-text-secondary) sm:text-xs">
            {label}
          </span>
        </span>
      </div>
    );
  }

  const tiles = (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-2 2xl:grid-cols-8">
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
      className="shrink-0 gap-2 border-(--color-border) p-3 shadow-none max-sm:p-2 sm:border-0 sm:bg-transparent sm:p-0 sm:ring-0"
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
