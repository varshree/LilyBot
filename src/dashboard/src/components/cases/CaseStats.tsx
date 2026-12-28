import { ChartBarIcon, GavelIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCaseStats } from "@/hooks/useCaseStats";
import { CASE_TYPES } from "./caseTypes";

export function CaseStats() {
  const { data, error } = useCaseStats();

  function tile(
    key: string | null,
    label: string,
    icon: ReactNode,
    tone: string,
  ) {
    return (
      <div
        key={key ?? "all"}
        className="flex min-w-0 items-center gap-3 rounded-xl border border-(--color-border) p-3"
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
          <span className="block text-xs leading-tight text-(--color-text-secondary)">
            {label}
          </span>
        </span>
      </div>
    );
  }

  return (
    <Dialog>
      <DialogTrigger
        aria-label="Case stats"
        className="grid size-10 shrink-0 cursor-pointer place-items-center self-start rounded-xl border border-(--color-border) bg-(--color-surface) text-(--color-primary) transition-colors hover:bg-(--btn-secondary-bg) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--btn-primary-bg)"
      >
        <ChartBarIcon className="size-4" aria-hidden />
      </DialogTrigger>

      <DialogContent className="max-h-[85dvh] overflow-y-auto bg-(--color-surface) sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Case stats</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tile(
            null,
            "All cases",
            <GavelIcon className="size-5" aria-hidden />,
            "bg-(--color-accent-light) text-(--color-primary)",
          )}

          {Object.entries(CASE_TYPES).map(
            ([key, { label, icon: Icon, tone }]) =>
              tile(key, label, <Icon className="size-5" aria-hidden />, tone),
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm">
            Stats couldn't be loaded.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
