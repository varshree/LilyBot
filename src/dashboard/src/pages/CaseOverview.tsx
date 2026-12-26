import { useState, type ReactNode } from "react";
import { useParams } from "react-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  Gavel,
  Minus,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useCaseOverview,
  type Change,
  type Period,
  type PeriodData,
  type User,
} from "@/hooks/useCaseOverview";

const PERIODS: Period[] = ["7d", "30d", "90d"];
const config = {
  current: { label: "This period", color: "var(--color-accent)" },
  previous: { label: "Last period", color: "var(--color-text-secondary)" },
  rolling_7d_avg: {
    label: "7-day average",
    color: "light-dark(#2563eb, #60a5fa)",
  },
} satisfies ChartConfig;

const muted = "text-(--color-text-secondary)";
const panel =
  "rounded-3xl border border-(--color-border) bg-(--color-surface) p-4 md:p-5";
const day = (d: string) =>
  new Date(d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const label = (t: string) =>
  t.charAt(0).toUpperCase() + t.slice(1).replaceAll("_", " ");
const getName = (user?: User) =>
  user?.username ?? user?.name ?? user?.display_name;
const handle = (id: string, user?: User) =>
  `@${getName(user) ?? `${id.slice(0, 10)}…`}`;

function Delta({ c }: { c: Change }) {
  const Icon =
    c.difference > 0 ? ArrowUpRight : c.difference < 0 ? ArrowDownRight : Minus;
  const tone =
    c.difference > 0
      ? "text-[light-dark(#15803d,#4ade80)] bg-green-500/15"
      : c.difference < 0
        ? "text-[light-dark(#b91c1c,#f87171)] bg-red-500/15"
        : `${muted} bg-gray-500/15`;
  const sign = c.difference > 0 ? "+" : "";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap md:px-2.5 md:py-1 md:text-sm ${tone}`}
    >
      <Icon className="size-3 md:size-4" />
      {c.difference === 0
        ? "No change"
        : `${sign}${c.difference.toLocaleString()} (${c.percentage_change === null ? "new" : `${sign}${c.percentage_change}%`})`}
    </span>
  );
}

function Panel({
  title,
  hint,
  children,
  className = "",
}: {
  title: string;
  hint: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`${panel} min-w-0 ${className}`}>
      <h2 className="text-base font-semibold md:text-lg">{title}</h2>
      <p className={`mb-4 text-xs md:text-sm ${muted}`}>{hint}</p>
      {children}
    </section>
  );
}

function Avatar({ user, className }: { user?: User; className: string }) {
  const avatar = user?.avatar_url ?? user?.avatar;
  return avatar?.startsWith("http") ? (
    <img
      src={avatar}
      alt=""
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  ) : (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-(--color-accent-light) font-semibold ${className}`}
    >
      {getName(user)?.charAt(0).toUpperCase() ?? "?"}
    </span>
  );
}

function CopyName({
  id,
  text,
  className = "",
}: {
  id: string;
  text: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Could not copy user ID", error);
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      title={`Copy user ID: ${id}`}
      className={`min-w-0 max-w-full cursor-pointer truncate hover:underline ${className}`}
    >
      {copied ? "Copied!" : text}
    </button>
  );
}

type Stat = { name: string; icon: LucideIcon; c: Change; spark: boolean };

function StatCards({
  stats,
  daily,
}: {
  stats: Stat[];
  daily: PeriodData["charts"]["daily"];
}) {
  const [open, setOpen] = useState<string | null>(null);
  const selected = stats.find((s) => s.name === open);

  const graph = (height: string) => (
    <ChartContainer config={config} className={`mt-2 w-full ${height}`}>
      <AreaChart data={daily}>
        <Area
          dataKey="current"
          type="monotone"
          stroke="var(--color-current)"
          fill="var(--color-current)"
          fillOpacity={0.15}
        />
      </AreaChart>
    </ChartContainer>
  );

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        {stats.map(({ name, icon: Icon, c, spark }) => (
          <div
            key={name}
            className={`relative min-w-0 rounded-2xl border bg-(--color-surface) p-3 text-center md:rounded-3xl md:border-(--color-border) md:p-5 md:text-left ${
              open === name
                ? "border-(--color-accent)"
                : "border-(--color-border)"
            }`}
          >
            <div className="flex flex-col items-center gap-1 text-xs md:flex-row md:gap-3 md:text-base">
              <Icon className="size-5 shrink-0" />
              {name}
            </div>
            <p className="my-1 text-2xl font-bold md:my-3 md:text-4xl">
              {c.current.toLocaleString()}
            </p>
            <div className="hidden md:block">
              <Delta c={c} />
              <p className={`mt-2 text-sm ${muted}`}>
                Last period: {c.previous.toLocaleString()}
              </p>
              {spark && graph("h-14")}
            </div>
            <button
              type="button"
              aria-label={`Show details for ${name}`}
              aria-expanded={open === name}
              onClick={() => setOpen(open === name ? null : name)}
              className="absolute inset-0 rounded-2xl md:hidden"
            />
          </div>
        ))}
      </div>

      <Sheet
        open={!!selected}
        onOpenChange={(isOpen) => !isOpen && setOpen(null)}
      >
        <SheetContent
          side="bottom"
          className="max-h-[75svh] gap-0 rounded-t-3xl bg-(--color-surface) pb-[env(safe-area-inset-bottom)]"
        >
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.name}</SheetTitle>
              </SheetHeader>
              <div className="min-h-0 overflow-y-auto px-4 pb-6 text-center">
                <p className="mb-2 text-5xl font-semibold tabular-nums">
                  {selected.c.current.toLocaleString()}
                </p>
                <Delta c={selected.c} />
                <p className={`mt-2 text-sm ${muted}`}>
                  Last period: {selected.c.previous.toLocaleString()}
                </p>
                {selected.spark && graph("h-32")}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default function CaseOverview() {
  const { guildId } = useParams();
  const [period, setPeriod] = useState<Period>("30d");
  const { data, error, isPending, refetch } = useCaseOverview(guildId, period);
  const view = data?.periods[period];
  const days = parseInt(period);

  const header = (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-(--color-border) pb-6">
      <div>
        <h1 className="text-2xl font-bold md:text-4xl">Case Overview</h1>
        <p className={`text-sm md:text-base ${muted}`}>
          The last {days} days compared to the previous {days} days.
        </p>
      </div>
      <div className="flex gap-1 rounded-2xl border border-(--color-border) p-1.5">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={p === period}
            onClick={() => setPeriod(p)}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
              p === period
                ? "border-(--color-border) bg-(--color-accent-light)"
                : `border-transparent ${muted}`
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </header>
  );

  if (!view) {
    return (
      <main className="space-y-6 p-4 md:p-8">
        {header}
        {error ? (
          <div className={panel}>
            <p className="mb-3">Could not load case data.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-xl bg-(--btn-primary-bg) px-4 py-2 text-(--btn-primary-text)"
            >
              Try again
            </button>
          </div>
        ) : isPending ? (
          <div className="grid grid-cols-3 gap-2 md:gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`${panel} h-28 animate-pulse md:h-52`} />
            ))}
          </div>
        ) : (
          <p className={muted}>No data for this period.</p>
        )}
      </main>
    );
  }

  const { comparison: cmp, charts, insights, current } = view;
  const users = data!.users;
  const total = cmp.total_cases;
  const stats: Stat[] = [
    { name: "Total cases", icon: Gavel, c: cmp.total_cases, spark: true },
    {
      name: "Members actioned",
      icon: Users,
      c: cmp.unique_targets,
      spark: false,
    },
    {
      name: "Active moderators",
      icon: ShieldCheck,
      c: cmp.unique_moderators,
      spark: false,
    },
  ];
  const types = cmp.by_type.map((t) => ({ ...t, name: label(t.type) }));
  const trendText = {
    increasing: "Daily cases are trending up.",
    decreasing: "Daily cases are trending down.",
    stable: "Daily cases are holding steady.",
    insufficient_data: "",
  }[insights.trend.direction];
  const highlights = [
    [
      "Most common action",
      insights.most_common_action
        ? `${label(insights.most_common_action.type)} (${insights.most_common_action.percentage}%)`
        : "None",
    ],
    [
      "Average per full day",
      insights.average_cases_per_complete_day ?? "Not enough data",
    ],
    [
      "Busiest day",
      insights.peak.cases
        ? `${insights.peak.dates.map(day).slice(0, 3).join(", ")} (${insights.peak.cases} cases)`
        : "None",
    ],
  ];

  return (
    <main className="space-y-4 p-4 md:p-8">
      {header}

      <p className="text-base md:text-xl">
        {total.difference === 0
          ? "Case volume is the same as last period."
          : `There were ${Math.abs(total.difference).toLocaleString()} ${total.difference > 0 ? "more" : "fewer"} cases than last period.`}{" "}
        <span className={muted}>{trendText}</span>
      </p>

      <StatCards stats={stats} daily={charts.daily} />

      <Panel
        title="Cases per day"
        hint="Solid lines represent the current period, while dashed lines show the previous period."
      >
        <ChartContainer config={config} className="h-64 w-full md:h-72">
          <LineChart data={charts.daily} margin={{ left: -20, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={day}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, p) => {
                    const d = p?.[0]?.payload;
                    return d ? `${day(d.date)} vs ${day(d.previous_date)}` : "";
                  }}
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Line
              dataKey="previous"
              type="monotone"
              stroke="var(--color-previous)"
              strokeDasharray="5 5"
              dot={false}
            />
            <Line
              dataKey="current"
              type="monotone"
              stroke="var(--color-current)"
              strokeWidth={3}
              dot={days === 7}
            />
            <Line
              dataKey="rolling_7d_avg"
              type="monotone"
              stroke="var(--color-rolling_7d_avg)"
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          title="Actions by type"
          hint="Green went up, red went down, grey is unchanged."
        >
          {types.length === 0 ? (
            <p className={muted}>No actions in either period.</p>
          ) : (
            <>
              <ChartContainer config={config} className="h-56 w-full md:h-64">
                <BarChart data={types} margin={{ left: -20 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar
                    dataKey="previous"
                    fill="var(--color-previous)"
                    fillOpacity={0.45}
                    radius={6}
                  />
                  <Bar
                    dataKey="current"
                    fill="var(--color-current)"
                    radius={6}
                  />
                </BarChart>
              </ChartContainer>
              <ul className="mt-3 space-y-2 text-xs md:text-base">
                {types.map((t) => (
                  <li
                    key={t.type}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="min-w-0">
                      {t.name}
                      <span className={`block md:ml-2 md:inline ${muted}`}>
                        {t.previous} → {t.current}
                      </span>
                    </span>
                    <Delta c={t} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        <Panel
          title="Moderator activity"
          hint="The number of cases handled compared to the previous period."
        >
          <ul className="max-h-[30rem] space-y-3 overflow-y-auto pr-2">
            {charts.moderators.map((m) => {
              const user = users[m.moderator_id];
              return (
                <li
                  key={m.moderator_id}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar user={user} className="size-11 md:size-14" />
                    <CopyName
                      id={m.moderator_id}
                      text={handle(m.moderator_id, user)}
                      className="text-sm font-semibold md:text-base"
                    />
                  </div>
                  <p className="shrink-0 text-sm tabular-nums md:text-base">
                    <b>{m.current.toLocaleString()}</b>{" "}
                    <span className={muted}>
                      was {m.previous.toLocaleString()}
                    </span>
                  </p>
                </li>
              );
            })}
          </ul>
          {charts.moderators.length === 0 && (
            <p className={muted}>No moderator activity yet.</p>
          )}
        </Panel>

        <div className="grid min-w-0 gap-4 xl:col-span-2 xl:grid-cols-[minmax(0,1fr)_16rem]">
          <Panel
            title="Most actioned members"
            hint={`Most cases in the last ${days} days.`}
          >
            <div className="@container">
              <ul className="grid gap-2 @xl:grid-cols-5">
                {current.top_targets.map((t) => {
                  const user = users[t.id];
                  return (
                    <li
                      key={t.id}
                      className="flex min-w-0 items-center gap-3 rounded-2xl border border-(--color-border) p-2 @xl:flex-col @xl:gap-1 @xl:p-3"
                    >
                      <Avatar user={user} className="size-10 @xl:size-14" />
                      <CopyName
                        id={t.id}
                        text={handle(t.id, user)}
                        className="text-sm @xl:w-full"
                      />
                      <span
                        className={`ml-auto text-sm whitespace-nowrap @xl:ml-0 ${muted}`}
                      >
                        <b className="text-(--color-text-primary)">{t.cases}</b>{" "}
                        cases
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
            {current.top_targets.length === 0 && (
              <p className={muted}>Nobody was actioned.</p>
            )}
          </Panel>

          <Panel title="Highlights" hint="Quick facts for this period.">
            <dl className="space-y-4">
              {highlights.map(([k, v]) => (
                <div key={k}>
                  <dt className={`text-sm ${muted}`}>{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      </div>
    </main>
  );
}
