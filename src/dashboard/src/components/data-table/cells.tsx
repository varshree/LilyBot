import type { ReactNode } from "react";
import { EyeIcon } from "@phosphor-icons/react";
import { Link, useLocation } from "react-router";
import { buttonVariants } from "@/components/ui/button";

const day = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const dayTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function ServerCell({
  guild,
  id,
}: {
  guild: { name: string; icon_url: string | null };
  id: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {guild.icon_url ? (
        <img
          src={guild.icon_url}
          alt=""
          className="size-9 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--color-accent-light) font-semibold text-(--color-primary)"
        >
          {guild.name.charAt(0).toUpperCase()}
        </div>
      )}
      <div className="min-w-0 leading-tight">
        <p className="truncate font-medium">{guild.name}</p>
        <h2 className="truncate text-xs text-(--color-text-secondary)">
          #{id}
        </h2>
      </div>
    </div>
  );
}

export function Tag({
  icon,
  tone,
  children,
}: {
  icon: ReactNode;
  tone: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${tone}`}
    >
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

export const ReasonCell = ({ reason }: { reason: string | null }) => (
  <p className="min-w-0 truncate">{reason || "No reason was given."}</p>
);

export function DateCell({
  value,
  withTime,
  fallback,
}: {
  value: string | null;
  withTime?: boolean;
  fallback?: string;
}) {
  const date = value ? new Date(value) : null;
  return (
    <span className="text-(--color-text-secondary)">
      {date ? (
        <time dateTime={date.toISOString()}>
          {(withTime ? dayTime : day).format(date)}
        </time>
      ) : (
        fallback
      )}
    </span>
  );
}

export function ViewLink({ to, label }: { to: string; label: string }) {
  const { search } = useLocation();
  return (
    <Link
      to={to}
      state={{ search }}
      aria-label={label}
      className={buttonVariants({ variant: "ghost", size: "icon" })}
    >
      <EyeIcon />
    </Link>
  );
}
