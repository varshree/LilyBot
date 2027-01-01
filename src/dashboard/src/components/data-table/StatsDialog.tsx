import type { ReactNode } from "react";
import { ChartBarIcon } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type Stat = {
  key: string;
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: string;
};

export function StatsDialog({
  title,
  stats,
  error,
}: {
  title: string;
  stats: Stat[];
  error: unknown;
}) {
  return (
    <Dialog>
      <DialogTrigger
        aria-label={title}
        className="grid size-10 shrink-0 cursor-pointer place-items-center self-start rounded-xl border border-(--color-border) bg-(--color-surface) text-(--color-primary) transition-colors hover:bg-(--btn-secondary-bg) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--btn-primary-bg)"
      >
        <ChartBarIcon className="size-4" aria-hidden />
      </DialogTrigger>

      <DialogContent className="max-h-[85dvh] overflow-y-auto bg-(--color-surface) sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.key}
              className="flex min-w-0 items-center gap-3 rounded-xl border border-(--color-border) p-3"
            >
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-lg ${s.tone ?? "bg-(--color-accent-light) text-(--color-primary)"}`}
              >
                {s.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-xl leading-tight font-bold tabular-nums">
                  {s.value}
                </span>
                <span className="block text-xs leading-tight break-words text-(--color-text-secondary)">
                  {s.label}
                </span>
              </span>
            </div>
          ))}
        </div>

        {!!error && (
          <p role="alert" className="text-sm">
            Stats couldn&apos;t be loaded.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
