import type { KeyboardEvent, ReactNode } from "react";
import { CaretDownIcon, CaretRightIcon } from "@phosphor-icons/react";

export type Tab = {
  id: string;
  label: ReactNode;
  dirty?: boolean;
};

const STYLES = {
  line: {
    list: "flex border-b border-(--color-border)",
    item: "flex-1 justify-center border-b-2 -mb-px",
    on: "border-(--color-text-primary) text-(--color-text-primary)",
    off: "border-transparent text-(--color-text-secondary)",
  },
  segment: {
    list: "flex gap-1 rounded-xl bg-(--btn-secondary-bg) p-1 sm:w-fit",
    item: "flex-1 justify-center rounded-lg sm:flex-none",
    on: "bg-(--color-surface) text-(--color-text-primary) shadow-sm",
    off: "text-(--color-text-secondary)",
  },
};

export function Tabs({
  name,
  label,
  tabs,
  value,
  onChange,
  variant = "line",
}: {
  name: string;
  label: string;
  tabs: Tab[];
  value: string;
  onChange: (id: string) => void;
  variant?: keyof typeof STYLES;
}) {
  const s = STYLES[variant];
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.id === value);
    const next = tabs[(i + step + tabs.length) % tabs.length].id;
    onChange(next);
    document.getElementById(`${name}-tab-${next}`)?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className={s.list} onKeyDown={move}>
      {tabs.map((t) => (
        <div
          key={t.id}
          role="presentation"
          className={`flex items-center ${s.item} ${value === t.id ? s.on : s.off}`}
        >
          <button
            type="button"
            role="tab"
            id={`${name}-tab-${t.id}`}
            aria-selected={value === t.id}
            aria-controls={`${name}-panel-${t.id}`}
            tabIndex={value === t.id ? 0 : -1}
            onClick={() => onChange(t.id)}
            className="flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-accent)"
          >
            {value === t.id ? (
              <CaretDownIcon aria-hidden className="size-3.5 shrink-0" />
            ) : (
              <CaretRightIcon aria-hidden className="size-3.5 shrink-0" />
            )}
            <span className="max-w-40 truncate">{t.label}</span>
            {t.dirty && (
              <span className="size-2 rounded-full bg-(--color-accent)">
                <span className="sr-only">Unsaved changes</span>
              </span>
            )}
          </button>
        </div>
      ))}
    </div>
  );
}

export function TabPanel({
  name,
  id,
  value,
  children,
}: {
  name: string;
  id: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={`${name}-panel-${id}`}
      aria-labelledby={`${name}-tab-${id}`}
      hidden={value !== id}
      className="min-w-0"
    >
      {children}
    </div>
  );
}
