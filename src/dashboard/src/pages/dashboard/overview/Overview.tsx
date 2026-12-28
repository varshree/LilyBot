import type { ReactNode } from "react";
import {
  ArrowUpRightIcon,
  BellIcon,
  ClipboardTextIcon,
  HardDrivesIcon,
  PlusIcon,
  PulseIcon,
  ShieldIcon,
  TicketIcon,
  TrendUpIcon,
  UsersIcon,
  type Icon,
} from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { useOverview } from "@/hooks/useOverview";
import type { ActivityItem } from "@/hooks/types";
import { cn } from "@/lib/utils";
import ProfileCard from "@/components/actor/ProfileCard";
import { Link } from "react-router";

const panel =
  "rounded-3xl border border-(--color-border) bg-(--color-surface) p-5 ring-0";

const activityIcons: Record<ActivityItem["type"], Icon> = {
  case: ShieldIcon,
  ticket: TicketIcon,
  application: ClipboardTextIcon,
  rank: TrendUpIcon,
};

const relativeTime = new Intl.RelativeTimeFormat(undefined, {
  numeric: "auto",
});

function timeAgo(iso: string) {
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (Math.abs(mins) < 60) return relativeTime.format(mins, "minute");
  if (Math.abs(mins) < 1440)
    return relativeTime.format(Math.round(mins / 60), "hour");
  return relativeTime.format(Math.round(mins / 1440), "day");
}

function Section({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card
      className={cn(
        panel,
        "min-h-0 gap-4 overflow-y-auto max-lg:gap-2 max-lg:p-3",
        className,
      )}
    >
      <h2 className="text-center text-3xl font-semibold text-(--color-text-primary) max-lg:text-left max-lg:text-sm">
        {title}
      </h2>
      {children}
    </Card>
  );
}

function FloatingPanel({
  title,
  icon: Icon,
  badge = 0,
  value,
  children,
}: {
  title: string;
  icon: Icon;
  badge?: number;
  value?: string;
  children: ReactNode;
}) {
  const label = value
    ? `${title}: ${value}`
    : badge
      ? `${title}, ${badge} unread`
      : title;

  return (
    <Sheet>
      <SheetTrigger
        aria-label={label}
        className={cn(
          "relative flex h-10 items-center justify-center gap-1.5 rounded-full border border-(--color-border) bg-(--color-surface) text-(--color-primary) focus-visible:outline-2 focus-visible:outline-(--color-primary) active:scale-95 motion-reduce:transform-none lg:hidden",
          value ? "w-24 min-w-0" : "size-12 shadow-lg",
        )}
      >
        <Icon size={16} aria-hidden className="shrink-0" />
        {value && (
          <span className="truncate text-sm font-semibold tabular-nums text-(--color-text-primary)">
            {value}
          </span>
        )}
        {badge > 0 && (
          <span
            aria-hidden
            className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-(--color-accent) px-1 text-xs font-semibold text-white"
          >
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[75svh] gap-0 rounded-t-3xl bg-(--color-surface) pb-[env(safe-area-inset-bottom)]"
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 overflow-y-auto px-4 pb-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

function Empty({ icon: Icon, text }: { icon: Icon; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-(--color-text-secondary)">
      <Icon size={24} className="text-(--color-primary)" />
      {text}
    </div>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const { data, error, retry } = useOverview();

  if (user === undefined) return <Skeleton className="m-4 h-96 rounded-3xl" />;
  if (user === null)
    return (
      <Empty
        icon={ShieldIcon}
        text="Log in with Discord to see your overview."
      />
    );

  const appeals = data?.stats.appeals_open;
  const openTickets = data?.stats.tickets_open;
  const pending = data?.stats.applications_pending;

  const stats = [
    {
      label: "My Cases",
      icon: ShieldIcon,
      value: data?.stats.cases,
      detail:
        appeals != null
          ? `${appeals} ${appeals === 1 ? "appeal" : "appeals"} open`
          : undefined,
      to: "/dashboard/cases",
    },
    {
      label: "My Tickets",
      icon: TicketIcon,
      value: data?.stats.tickets_opened,
      detail: openTickets != null ? `${openTickets} open` : undefined,
      to: "/dashboard/tickets",
    },
    {
      label: "My Apps",
      icon: ClipboardTextIcon,
      value: data?.stats.applications_taken,
      detail: pending != null ? `${pending} pending` : undefined,
      to: "/dashboard/applications",
    },
  ];

  const notifications = !data ? (
    <Skeleton className="h-24" />
  ) : data.notifications.length === 0 ? (
    <Empty icon={BellIcon} text="You’re all caught up." />
  ) : (
    <ul className="divide-y divide-(--color-border)">
      {data.notifications.map((n) => (
        <li key={n.id} className="flex gap-3 py-3">
          <span
            className={cn(
              "mt-2 size-2 shrink-0 rounded-full",
              !n.read && "bg-(--color-accent)",
            )}
            aria-label={n.read ? undefined : "Unread"}
          />
          <div className="min-w-0 flex-1">
            <p className={cn("text-sm", !n.read && "font-semibold")}>
              {n.title}
            </p>
            <p className="text-sm text-(--color-text-secondary)">{n.body}</p>
          </div>
          <time
            dateTime={n.created_at}
            className="shrink-0 text-xs text-(--color-text-secondary)"
          >
            {new Date(n.created_at).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
            })}
          </time>
        </li>
      ))}
    </ul>
  );

  const activity = !data ? (
    <Skeleton className="h-24" />
  ) : data.activity.length === 0 ? (
    <Empty
      icon={PulseIcon}
      text="Nothing yet. Your tickets and applications show up here."
    />
  ) : (
    <ul className="divide-y divide-(--color-border)">
      {data.activity.slice(0, 5).map((item) => {
        const Icon = activityIcons[item.type];
        return (
          <li key={item.id} className="flex items-center gap-3 py-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--color-accent-light)">
              <Icon size={16} aria-hidden className="text-(--color-primary)" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{item.title}</p>
              <p className="truncate text-xs text-(--color-text-secondary)">
                {item.server_name}
              </p>
            </div>
            <time
              dateTime={item.created_at}
              className="shrink-0 text-xs text-(--color-text-secondary)"
            >
              {timeAgo(item.created_at)}
            </time>
          </li>
        );
      })}
    </ul>
  );

  return (
    // 5rem = the space above the page on mobile (sidebar toggle + padding)
    <div className="flex min-h-[calc(100svh-5rem)] w-full flex-col gap-2 p-0 lg:grid lg:h-[calc(100svh-6rem)] lg:min-h-[38rem] lg:grid-cols-[minmax(0,30fr)_minmax(0,66fr)] lg:gap-4 lg:p-2">
      <ProfileCard
        user={user}
        timezone={data?.timezone}
        prefix={data?.prefix}
        teams={data?.teams}
      />

      <div className="flex min-w-0 shrink-0 flex-col gap-2 lg:grid lg:min-h-0 lg:shrink lg:grid-rows-[minmax(0,152fr)_minmax(0,280fr)_minmax(0,233fr)] lg:gap-4">
        <div className="flex min-h-0 gap-2 max-lg:order-last max-lg:justify-center lg:grid lg:grid-cols-3 lg:gap-12">
          {stats.map(({ label, icon: Icon, value, detail, to }) => (
            <div key={label} className="contents">
              <FloatingPanel
                title={label}
                icon={Icon}
                value={value?.toLocaleString() ?? "–"}
              >
                <div className="flex flex-col items-center gap-2 text-center">
                  <p className="text-5xl font-semibold tabular-nums text-(--color-text-primary)">
                    {value?.toLocaleString() ?? "–"}
                  </p>
                  {detail && (
                    <p className="text-sm text-(--color-primary)">{detail}</p>
                  )}
                  <Link
                    to={to}
                    className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-(--color-accent-light) text-sm font-medium text-(--color-text-primary) no-underline"
                  >
                    View {label}
                    <ArrowUpRightIcon size={16} aria-hidden />
                  </Link>
                </div>
              </FloatingPanel>

              <Card
                className={cn(
                  panel,
                  "group relative min-h-0 min-w-0 items-center justify-center gap-1 p-3 text-center max-lg:hidden",
                )}
              >
                <Link
                  to={to}
                  aria-label={`View ${label}`}
                  title={`View ${label}`}
                  className={cn(
                    "absolute top-3 right-3 inline-flex size-9 items-center justify-center rounded-full",
                    "text-(--color-text-secondary) opacity-0 transition-all duration-200",
                    "hover:bg-(--color-accent-light) hover:text-(--color-primary)",
                    "group-hover:opacity-100 group-focus-within:opacity-100",
                    "focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-(--color-primary)",
                  )}
                >
                  <ArrowUpRightIcon className="size-4.5" aria-hidden />
                </Link>

                {!data && !error ? (
                  <Skeleton className="h-16 w-20" />
                ) : (
                  <p className="text-[clamp(2.5rem,6svh,4rem)] leading-none font-semibold tabular-nums text-(--color-text-primary)">
                    {value?.toLocaleString() ?? "–"}
                  </p>
                )}

                <p className="flex items-center gap-2 text-xl text-(--color-text-secondary)">
                  <Icon
                    aria-hidden
                    className="size-5 shrink-0 text-(--color-primary)"
                  />
                  {label}
                </p>

                {detail && (
                  <p className="text-sm leading-tight text-(--color-primary)">
                    {detail}
                  </p>
                )}
              </Card>
            </div>
          ))}

          {!error && (
            <div className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex flex-col gap-3 lg:hidden">
              <FloatingPanel title="Recent activity" icon={PulseIcon}>
                {activity}
              </FloatingPanel>
              <FloatingPanel
                title="Notifications"
                icon={BellIcon}
                badge={data?.notifications.filter((n) => !n.read).length}
              >
                {notifications}
              </FloatingPanel>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className={cn(
              panel,
              "flex flex-wrap items-center justify-between gap-3 self-start max-lg:p-3",
            )}
          >
            <p className="text-sm">
              Your overview didn’t load. Check your connection and try again.
            </p>
            <Button size="sm" onClick={retry}>
              Try again
            </Button>
          </div>
        )}

        {!error && (
          <>
            <Section
              title="Manage servers"
              className="overflow-hidden max-lg:h-42 max-lg:shrink-0"
            >
              {!data ? (
                <Skeleton className="h-32 max-lg:h-20" />
              ) : data.servers.length === 0 ? (
                <Empty
                  icon={HardDrivesIcon}
                  text="No servers yet. Servers you can manage show up here."
                />
              ) : (
                <ul className="flex min-h-0 flex-1 snap-x gap-4 overflow-x-auto overflow-y-hidden pt-1 pb-2 max-lg:gap-2 max-lg:pb-0">
                  {data.servers.map((server) => (
                    <li
                      key={server.id}
                      className="h-full w-28 shrink-0 snap-start lg:w-60"
                    >
                      <Link
                        to={`/dashboard/guilds/${server.id}`}
                        aria-label={`Manage ${server.name}`}
                        className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-(--color-border) bg-(--color-bg) no-underline transition duration-200 hover:-translate-y-1 hover:border-(--color-accent) hover:shadow-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-primary) active:translate-y-0 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none"
                      >
                        <div className="relative min-h-0 flex-1 overflow-hidden bg-(--color-accent-light)">
                          {server.icon_url ? (
                            <img
                              src={server.icon_url}
                              alt=""
                              className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none"
                            />
                          ) : (
                            <span className="absolute inset-0 grid place-items-center text-3xl font-semibold text-(--color-primary) lg:text-6xl">
                              {server.name.charAt(0).toUpperCase()}
                            </span>
                          )}

                          <span
                            aria-hidden
                            className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-(--color-surface) text-(--color-primary) shadow-sm transition-colors group-hover:bg-(--color-accent) group-hover:text-white lg:top-2 lg:right-2 lg:size-9"
                          >
                            <PlusIcon className="size-3.5 lg:size-4.5" />
                          </span>
                        </div>

                        <div className="shrink-0 p-2 transition-colors group-hover:bg-(--color-accent-light) max-lg:py-1 lg:p-3">
                          <h3 className="truncate text-xs font-semibold text-(--color-text-primary) lg:text-base">
                            {server.name}
                          </h3>
                          <p className="flex items-center gap-1 truncate text-[0.6875rem] text-(--color-text-secondary) lg:text-xs">
                            <UsersIcon size={12} className="shrink-0" />
                            {server.member_count?.toLocaleString()} members
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <div className="hidden min-h-0 gap-4 lg:grid lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)]">
              <Section title="Notifications">{notifications}</Section>
              <Section title="Recent activity">{activity}</Section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
