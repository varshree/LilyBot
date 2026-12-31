import { useId, useState } from "react";
import { useParams } from "react-router";
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  GavelIcon,
  MinusIcon,
  ShieldCheckIcon,
  UsersIcon,
  type Icon,
} from "@phosphor-icons/react";
import { Area, AreaChart, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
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
import { useCaseOverview } from "@/hooks/useCaseOverview";
import type {
  CasePeriodData,
  CaseTypeRow,
  CaseWindow,
  DiscordUserRef,
  Metric,
  TrendDirection,
} from "@/hooks/types";

const PERIODS: CaseWindow[] = ["7d", "30d", "90d"];
const config = {
  cases: { label: "Cases", color: "var(--color-accent)" },
} satisfies ChartConfig;

const PIE_COLORS = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `var(--series-${i})`);

const muted = "text-(--color-text-secondary)";
const panel =
  "rounded-2xl border border-(--color-border) bg-(--color-surface) p-3 md:rounded-3xl md:p-5";
const heading = "text-sm font-semibold md:text-lg";
const day = (d: string) =>
  new Date(d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const label = (t: string) =>
  t.charAt(0).toUpperCase() + t.slice(1).replaceAll("_", " ");
const getName = (user?: DiscordUserRef) => user?.username;
const handle = (id: string, user?: DiscordUserRef) =>
  `@${getName(user) ?? `${id.slice(0, 10)}…`}`;

function Delta({ c }: { c: Omit<Metric, "value"> }) {
  const Icon =
    c.change > 0
      ? ArrowUpRightIcon
      : c.change < 0
        ? ArrowDownRightIcon
        : MinusIcon;
  const tone =
    c.change > 0
      ? "text-(--color-positive) bg-(--color-positive)/12"
      : c.change < 0
        ? "text-(--color-negative) bg-(--color-negative)/12"
        : `${muted} bg-(--color-accent-light)`;
  const sign = c.change > 0 ? "+" : "";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap md:px-2.5 md:py-1 md:text-sm ${tone}`}
    >
      <Icon className="size-3 md:size-4" />
      {c.change === 0
        ? "No change"
        : `${sign}${c.change.toLocaleString()} (${c.percentage_change === null ? "new" : `${sign}${c.percentage_change}%`})`}
    </span>
  );
}

function Toggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; text: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex shrink-0 gap-1 rounded-xl border border-(--color-border) p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold md:px-4 md:py-1.5 md:text-sm ${
            o.value === value
              ? "border-(--color-border) bg-(--color-accent-light)"
              : `border-transparent ${muted}`
          }`}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}

function Avatar({ user }: { user?: DiscordUserRef }) {
  const avatar = user?.avatar_url;
  const size = "size-7 shrink-0 rounded-full md:size-9";
  return avatar?.startsWith("http") ? (
    <img src={avatar} alt="" className={`${size} object-cover`} />
  ) : (
    <span
      className={`${size} grid place-items-center bg-(--color-accent-light) font-semibold`}
    >
      {getName(user)?.charAt(0).toUpperCase() ?? "?"}
    </span>
  );
}

function CopyName({ id, text }: { id: string; text: string }) {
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
      className="max-w-full min-w-0 cursor-pointer truncate text-xs font-medium hover:underline md:text-sm"
    >
      {copied ? "Copied!" : text}
    </button>
  );
}

function UserCell({
  id,
  user,
  rank,
}: {
  id: string;
  user?: DiscordUserRef;
  rank: number;
}) {
  return (
    <td className="w-full max-w-0 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <Avatar user={user} />
        <div className="min-w-0">
          <CopyName id={id} text={handle(id, user)} />
          <p className={`${muted} text-[11px] md:text-xs`}>Rank #{rank}</p>
        </div>
      </div>
    </td>
  );
}

type Daily = CasePeriodData["daily"];
type SeriesKey = "cases" | "unique_targets" | "unique_moderators";

function Blend({ text }: { text: string }) {
  return (
    <span key={text} className="value-blend inline-block tabular-nums">
      {text}
    </span>
  );
}

function Graph({
  data,
  dataKey,
  onHover,
  className,
  axis = false,
}: {
  data: Daily;
  dataKey: SeriesKey;
  onHover: (index: number | null) => void;
  className: string;
  axis?: boolean;
}) {
  const id = useId().replaceAll(":", "");
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - box.left) / box.width;
    const index = Math.round(ratio * (data.length - 1));
    onHover(Math.max(0, Math.min(data.length - 1, index)));
  };

  return (
    <div
      className="touch-pan-y"
      onPointerDown={scrub}
      onPointerMove={scrub}
      onPointerLeave={() => onHover(null)}
      onPointerCancel={() => onHover(null)}
    >
      <ChartContainer
        config={config}
        className={`aspect-auto w-full ${className}`}
      >
        <AreaChart
          data={data}
          margin={{ top: 6, right: 0, bottom: 2, left: 0 }}
        >
          <defs>
            <linearGradient id={`fill${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--color-accent)"
                stopOpacity={0.3}
              />
              <stop
                offset="100%"
                stopColor="var(--color-accent)"
                stopOpacity={0}
              />
            </linearGradient>
            <linearGradient
              id={`line${id}`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="0"
              x2="100%"
              y2="0"
            >
              <stop
                offset="0%"
                stopColor="var(--color-accent)"
                stopOpacity={0.15}
              />
              <stop offset="15%" stopColor="var(--color-accent)" />
              <stop offset="85%" stopColor="var(--color-accent)" />
              <stop
                offset="100%"
                stopColor="var(--color-accent)"
                stopOpacity={0.15}
              />
            </linearGradient>
          </defs>
          {axis && (
            <XAxis
              dataKey="date"
              tickFormatter={day}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
              interval="preserveStartEnd"
            />
          )}
          <YAxis hide domain={[0, "dataMax"]} />
          <ChartTooltip
            content={() => null}
            cursor={{ stroke: "var(--color-border)" }}
          />
          <Area
            dataKey={dataKey}
            type="monotone"
            stroke={`url(#line${id})`}
            strokeWidth={2.5}
            fill={`url(#fill${id})`}
            dot={false}
            activeDot={{
              r: 4,
              fill: "var(--color-accent)",
              stroke: "var(--color-surface)",
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}

type Stat = { name: string; icon: Icon; c: Metric; dataKey: SeriesKey };

function StatCard({
  stat: s,
  daily,
  open,
  onToggle,
}: {
  stat: Stat;
  daily: Daily;
  open: boolean;
  onToggle: () => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const point = hover === null ? undefined : daily[hover];

  return (
    <div
      className={`relative min-w-0 overflow-hidden rounded-2xl border bg-(--color-surface) p-2 text-center md:rounded-3xl md:p-5 md:text-left ${
        open ? "border-(--color-accent)" : "border-(--color-border)"
      }`}
    >
      <div className="flex flex-col items-center gap-1 text-[11px] leading-tight md:flex-row md:flex-wrap md:gap-2 md:text-base">
        <s.icon className="size-4 shrink-0 md:size-5" />
        {s.name}
        <div className="ml-auto hidden md:block">
          <Delta c={s.c} />
        </div>
      </div>
      <p className="mt-1 text-lg font-bold md:mt-3 md:text-4xl">
        <Blend text={(point ? point[s.dataKey] : s.c.value).toLocaleString()} />
      </p>
      <p className={`hidden text-sm md:block ${muted}`}>
        <Blend text={point ? day(point.date) : "Whole period"} />
      </p>
      <Graph
        data={daily}
        dataKey={s.dataKey}
        onHover={setHover}
        className="mt-2 h-8 md:h-20"
      />
      <button
        type="button"
        aria-label={`Show details for ${s.name}`}
        aria-expanded={open}
        onClick={onToggle}
        className="absolute inset-0 rounded-2xl md:hidden"
      />
    </div>
  );
}

function Detail({ stat: s, daily }: { stat: Stat; daily: Daily }) {
  const [hover, setHover] = useState<number | null>(null);
  const point = hover === null ? undefined : daily[hover];

  return (
    <div className="min-h-0 overflow-y-auto px-4 pb-6 text-center">
      <p className="text-3xl font-semibold">
        <Blend text={(point ? point[s.dataKey] : s.c.value).toLocaleString()} />
      </p>
      <p className={`mb-2 text-xs ${muted}`}>
        <Blend text={point ? day(point.date) : "Whole period"} />
      </p>
      <Delta c={s.c} />
      <Graph
        data={daily}
        dataKey={s.dataKey}
        onHover={setHover}
        className="mt-3 h-32"
      />
    </div>
  );
}

function StatCards({ stats, daily }: { stats: Stat[]; daily: Daily }) {
  const [open, setOpen] = useState<string | null>(null);
  const selected = stats.find((s) => s.name === open);

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        {stats.map((s) => (
          <StatCard
            key={s.name}
            stat={s}
            daily={daily}
            open={open === s.name}
            onToggle={() => setOpen(open === s.name ? null : s.name)}
          />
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
              <Detail key={selected.name} stat={selected} daily={daily} />
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function DailyCases({ daily, total }: { daily: Daily; total: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const point = hover === null ? undefined : daily[hover];

  return (
    <section className={`${panel} min-w-0`}>
      <h2 className={heading}>Cases per day</h2>
      <p className="text-2xl font-bold md:text-4xl">
        <Blend text={(point?.cases ?? total).toLocaleString()} />
      </p>
      <p className={`text-xs md:text-sm ${muted}`}>
        <Blend text={point ? day(point.date) : "Whole period"} />
      </p>
      <Graph
        data={daily}
        dataKey="cases"
        onHover={setHover}
        className="mt-3 h-52 text-[10px] md:h-72 md:text-xs"
        axis
      />
    </section>
  );
}

function ActionsByType({ types }: { types: CaseTypeRow[] }) {
  const rows = types.map((t, i) => ({
    ...t,
    name: label(t.type),
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));

  return (
    <section className={`${panel} min-w-0`}>
      <h2 className={`mb-2 ${heading}`}>Actions by type</h2>

      {rows.length === 0 ? (
        <p className={`text-xs md:text-base ${muted}`}>
          No actions in this period.
        </p>
      ) : (
        <ChartContainer
          config={config}
          className="mx-auto aspect-square h-52 md:h-96"
        >
          <PieChart>
            <ChartTooltip
              content={<ChartTooltipContent hideLabel nameKey="name" />}
            />
            <Pie
              data={rows}
              dataKey="cases"
              nameKey="name"
              stroke="var(--color-surface)"
              strokeWidth={2}
            >
              {rows.map((r) => (
                <Cell key={r.type} fill={r.color} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      )}

      <ul className="mt-3 space-y-2 text-xs md:space-y-3 md:text-base">
        {rows.map((r) => (
          <li key={r.type} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: r.color }}
            />
            <span className="min-w-0 flex-1 truncate">{r.name}</span>
            <span className="tabular-nums">
              {r.cases.toLocaleString()}
              <span className={`ml-1 ${muted}`}>({r.percentage}%)</span>
            </span>
            <Delta c={r} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function CaseOverview() {
  const { guildId } = useParams();
  const [period, setPeriod] = useState<CaseWindow>("30d");
  const [showHighlights, setShowHighlights] = useState(false);
  const { data, error, isPending, refetch } = useCaseOverview(guildId, period);
  const view = data?.periods[period];
  const days = parseInt(period);

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-(--color-border) pb-3 md:items-end md:gap-4 md:pb-6">
      <div>
        <h1 className="text-lg font-bold md:text-4xl">Case Overview</h1>
        <p className={`text-xs md:text-base ${muted}`}>
          Activity in the last {days} days.
        </p>
      </div>
      <div className="flex items-center gap-2">
        {view && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setShowHighlights(true)}
            className="cursor-pointer rounded-xl border border-(--color-border) bg-(--color-surface) px-3 py-2 text-xs font-semibold md:px-4 md:py-2.5 md:text-sm"
          >
            Highlights
          </button>
        )}
        <Toggle
          value={period}
          onChange={setPeriod}
          options={PERIODS.map((p) => ({ value: p, text: p }))}
        />
      </div>
    </header>
  );

  if (!view) {
    return (
      <main className="space-y-4 p-3 md:space-y-6 md:p-8">
        {header}
        {error ? (
          <div className={`${panel} text-sm`}>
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
          <p className={`text-sm ${muted}`}>No data for this period.</p>
        )}
      </main>
    );
  }

  const { summary, daily, moderators, top_targets, insights } = view;
  const users: Record<string, DiscordUserRef> = data?.users ?? {};
  const total = summary.total_cases;
  const stats: Stat[] = [
    {
      name: "Total Cases",
      icon: GavelIcon,
      c: summary.total_cases,
      dataKey: "cases",
    },
    {
      name: "Users Actioned",
      icon: UsersIcon,
      c: summary.unique_targets,
      dataKey: "unique_targets",
    },
    {
      name: "Active Staffs",
      icon: ShieldCheckIcon,
      c: summary.unique_moderators,
      dataKey: "unique_moderators",
    },
  ];
  const trendMessages: Record<TrendDirection, string> = {
    increasing: "Daily cases are trending up.",
    decreasing: "Daily cases are trending down.",
    stable: "Daily cases are holding steady.",
    insufficient_data: "",
  };
  const direction: TrendDirection = insights.trend.direction;
  const trendText = trendMessages[direction];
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
    <main className="space-y-3 p-3 md:space-y-4 md:p-8">
      {header}

      <p className="text-xs md:text-xl">
        {total.change === 0
          ? "Case volume is the same as last period."
          : `There were ${Math.abs(total.change).toLocaleString()} ${total.change > 0 ? "more" : "fewer"} cases than last period.`}{" "}
        <span className={muted}>{trendText}</span>
      </p>

      <StatCards stats={stats} daily={daily} />

      <DailyCases key={period} daily={daily} total={total.value} />

      <div className="grid items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <ActionsByType types={view.by_type} />

        <div className="min-w-0 space-y-3 md:space-y-4">
          <section className="min-w-0">
            <h2 className={heading}>Moderator activity</h2>
            <p className={`${muted} mb-2 text-xs md:mb-3 md:text-sm`}>
              Cases handled, with change from last period.
            </p>
            <div className="max-h-72 overflow-auto rounded-xl border border-(--color-border) bg-(--color-surface)">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="sticky top-0 z-10 bg-(--color-bg)">
                  <tr className={`${muted} h-9 md:h-11`}>
                    <th className="px-3 font-medium">Moderator</th>
                    <th className="px-3 font-medium">Cases</th>
                    <th className="px-3 font-medium">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {moderators.map((m, index) => (
                    <tr
                      key={m.moderator_id}
                      className="border-t border-(--color-border)"
                    >
                      <UserCell
                        id={m.moderator_id}
                        user={users[m.moderator_id]}
                        rank={index + 1}
                      />
                      <td className="px-3 tabular-nums">
                        {m.cases.toLocaleString()}
                      </td>
                      <td className="px-3">
                        <Delta c={m} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {moderators.length === 0 && (
                <p
                  className={`${muted} border-t border-(--color-border) p-3 text-xs`}
                >
                  No moderator activity yet.
                </p>
              )}
            </div>
          </section>

          <section className="min-w-0">
            <h2 className={heading}>Most actioned members</h2>
            <p className={`${muted} mb-2 text-xs md:mb-3 md:text-sm`}>
              Most cases in the last {days} days.
            </p>
            <div className="max-h-72 overflow-auto rounded-xl border border-(--color-border) bg-(--color-surface)">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="sticky top-0 z-10 bg-(--color-bg)">
                  <tr className={`${muted} h-9 md:h-11`}>
                    <th className="px-3 font-medium">Member</th>
                    <th className="px-3 font-medium">Cases</th>
                  </tr>
                </thead>
                <tbody>
                  {top_targets.map((t, index) => (
                    <tr key={t.id} className="border-t border-(--color-border)">
                      <UserCell id={t.id} user={users[t.id]} rank={index + 1} />
                      <td className="px-3 tabular-nums">
                        {t.cases.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {top_targets.length === 0 && (
                <p
                  className={`${muted} border-t border-(--color-border) p-3 text-xs`}
                >
                  Nobody was actioned.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      <Sheet open={showHighlights} onOpenChange={setShowHighlights}>
        <SheetContent side="right" className="gap-0 bg-(--color-surface)">
          <SheetHeader>
            <SheetTitle>Highlights</SheetTitle>
          </SheetHeader>
          <dl className="space-y-4 overflow-y-auto px-4 pb-6 text-sm md:text-base">
            {highlights.map(([k, v]) => (
              <div key={k}>
                <dt className={muted}>{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </SheetContent>
      </Sheet>
    </main>
  );
}
