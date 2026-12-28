import { useState } from "react";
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
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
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
import { useCaseOverview } from "@/hooks/useCaseOverview";
import type {
  CasePeriodData,
  CaseWindow,
  Change,
  DiscordUserRef,
  TrendDirection,
} from "@/hooks/types";

const PERIODS: CaseWindow[] = ["7d", "30d", "90d"];
const config = {
  current: { label: "This period", color: "var(--color-accent)" },
  previous: { label: "Last period", color: "var(--color-text-secondary)" },
  rolling_7d_avg: {
    label: "7-day average",
    color: "light-dark(#2563eb, #60a5fa)",
  },
} satisfies ChartConfig;

const PIE_COLORS = [
  "light-dark(#2563eb, #60a5fa)",
  "var(--color-accent)",
  "light-dark(#0f766e, #2dd4bf)",
  "light-dark(#7c3aed, #a78bfa)",
  "light-dark(#db2777, #f472b6)",
  "light-dark(#dc2626, #f87171)",
  "light-dark(#65a30d, #a3e635)",
  "light-dark(#475569, #94a3b8)",
];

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

function Delta({ c }: { c: Change }) {
  const Icon =
    c.difference > 0
      ? ArrowUpRightIcon
      : c.difference < 0
        ? ArrowDownRightIcon
        : MinusIcon;
  const tone =
    c.difference > 0
      ? "text-[light-dark(#15803d,#4ade80)] bg-green-500/15"
      : c.difference < 0
        ? "text-[light-dark(#b91c1c,#f87171)] bg-red-500/15"
        : `${muted} bg-gray-500/15`;
  const sign = c.difference > 0 ? "+" : "";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap md:px-2.5 md:py-1 md:text-sm ${tone}`}
    >
      <Icon className="size-3 md:size-4" />
      {c.difference === 0
        ? "No change"
        : `${sign}${c.difference.toLocaleString()} (${c.percentage_change === null ? "new" : `${sign}${c.percentage_change}%`})`}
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

// dataKey / previousKey are the field names read from charts.daily
type Stat = {
  name: string;
  icon: Icon;
  c: Change;
  dataKey: string;
  previousKey: string;
};

function StatCards({
  stats,
  daily,
}: {
  stats: Stat[];
  daily: CasePeriodData["charts"]["daily"];
}) {
  const [open, setOpen] = useState<string | null>(null);
  const selected = stats.find((s) => s.name === open);

  const graph = (s: Stat, height: string) =>
    daily.some((d) => s.dataKey in d) ? (
      <ChartContainer config={config} className={`mt-2 w-full ${height}`}>
        <LineChart data={daily} margin={{ top: 4, bottom: 4 }}>
          <Line
            dataKey={s.previousKey}
            type="monotone"
            stroke="var(--color-previous)"
            strokeDasharray="4 4"
            strokeOpacity={0.6}
            dot={false}
          />
          <Line
            dataKey={s.dataKey}
            type="monotone"
            stroke="var(--color-current)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ChartContainer>
    ) : (
      <p className={`mt-2 text-[11px] ${muted}`}>No daily data</p>
    );

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        {stats.map((s) => (
          <div
            key={s.name}
            className={`relative min-w-0 rounded-2xl border bg-(--color-surface) p-2 text-center md:rounded-3xl md:p-5 md:text-left ${
              open === s.name
                ? "border-(--color-accent)"
                : "border-(--color-border)"
            }`}
          >
            <div className="flex flex-col items-center gap-1 text-[11px] leading-tight md:flex-row md:flex-wrap md:gap-2 md:text-base">
              <s.icon className="size-4 shrink-0 md:size-5" />
              {s.name}
              <div className="ml-auto hidden md:block">
                <Delta c={s.c} />
              </div>
            </div>
            <p className="my-1 text-lg font-bold md:my-3 md:text-4xl">
              {s.c.current.toLocaleString()}
            </p>
            <p className={`hidden text-sm md:block ${muted}`}>
              Last period: {s.c.previous.toLocaleString()}
            </p>
            {graph(s, "h-8 md:h-14")}
            <button
              type="button"
              aria-label={`Show details for ${s.name}`}
              aria-expanded={open === s.name}
              onClick={() => setOpen(open === s.name ? null : s.name)}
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
                <p className="mb-2 text-3xl font-semibold tabular-nums">
                  {selected.c.current.toLocaleString()}
                </p>
                <Delta c={selected.c} />
                <p className={`mt-2 text-xs ${muted}`}>
                  Last period: {selected.c.previous.toLocaleString()}
                </p>
                {graph(selected, "h-32")}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

type TypeRow = Change & { type: string };

function ActionsByType({ types }: { types: TypeRow[] }) {
  const [tab, setTab] = useState<"current" | "previous">("current");
  // Colours are assigned before filtering so they stay the same across tabs
  const rows = types.map((t, i) => ({
    ...t,
    name: label(t.type),
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));
  const total = rows.reduce((sum, r) => sum + r[tab], 0);

  return (
    <section className={`${panel} min-w-0`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className={heading}>Actions by type</h2>
        <Toggle
          value={tab}
          onChange={setTab}
          options={[
            { value: "current", text: "Current" },
            { value: "previous", text: "Previous" },
          ]}
        />
      </div>

      {total === 0 ? (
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
              data={rows.filter((r) => r[tab] > 0)}
              dataKey={tab}
              nameKey="name"
              stroke="var(--color-surface)"
              strokeWidth={2}
            >
              {rows
                .filter((r) => r[tab] > 0)
                .map((r) => (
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
              {r[tab].toLocaleString()}
              <span className={`ml-1 ${muted}`}>
                ({total ? ((r[tab] / total) * 100).toFixed(1) : 0}%)
              </span>
            </span>
            {tab === "current" && <Delta c={r} />}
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
          The last {days} days compared to the previous {days} days.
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

  const { comparison: cmp, charts, insights, current } = view;
  const users: Record<string, DiscordUserRef> = data?.users ?? {};
  const total = cmp.total_cases;
  const stats: Stat[] = [
    {
      name: "Total Cases",
      icon: GavelIcon,
      c: cmp.total_cases,
      dataKey: "current",
      previousKey: "previous",
    },
    {
      name: "Users Actioned",
      icon: UsersIcon,
      c: cmp.unique_targets,
      dataKey: "unique_targets",
      previousKey: "previous_unique_targets",
    },
    {
      name: "Active Staffs",
      icon: ShieldCheckIcon,
      c: cmp.unique_moderators,
      dataKey: "unique_moderators",
      previousKey: "previous_unique_moderators",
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
        {total.difference === 0
          ? "Case volume is the same as last period."
          : `There were ${Math.abs(total.difference).toLocaleString()} ${total.difference > 0 ? "more" : "fewer"} cases than last period.`}{" "}
        <span className={muted}>{trendText}</span>
      </p>

      <StatCards stats={stats} daily={charts.daily} />

      <section className={`${panel} min-w-0`}>
        <h2 className={`mb-3 ${heading}`}>Cases per day</h2>
        <ChartContainer
          config={config}
          className="h-52 w-full text-[10px] md:h-72 md:text-xs"
        >
          <LineChart data={charts.daily} margin={{ right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={day}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
            />
            <YAxis
              width="auto"
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
            />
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
            <ChartLegend
              content={
                <ChartLegendContent className="gap-3 whitespace-nowrap" />
              }
            />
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
              strokeWidth={2}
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
      </section>

      <div className="grid items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <ActionsByType types={cmp.by_type} />

        <div className="min-w-0 space-y-3 md:space-y-4">
          <section className="min-w-0">
            <h2 className={heading}>Moderator activity</h2>
            <p className={`${muted} mb-2 text-xs md:mb-3 md:text-sm`}>
              Cases handled compared to the previous period.
            </p>
            <div className="max-h-72 overflow-auto rounded-xl border border-(--color-border) bg-(--color-surface)">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="sticky top-0 z-10 bg-(--color-bg)">
                  <tr className={`${muted} h-9 md:h-11`}>
                    <th className="px-3 font-medium">Moderator</th>
                    <th className="px-3 font-medium">Cases</th>
                    <th className="px-3 font-medium">Previous</th>
                  </tr>
                </thead>
                <tbody>
                  {charts.moderators.map((m, index) => (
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
                        {m.current.toLocaleString()}
                      </td>
                      <td className="px-3 tabular-nums">
                        {m.previous.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {charts.moderators.length === 0 && (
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
                  {current.top_targets.map((t, index) => (
                    <tr key={t.id} className="border-t border-(--color-border)">
                      <UserCell id={t.id} user={users[t.id]} rank={index + 1} />
                      <td className="px-3 tabular-nums">
                        {t.cases.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {current.top_targets.length === 0 && (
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
