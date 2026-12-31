import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import type { ModPeriod, ModRange, ModStatsData } from "@/hooks/types";
import { useStaffModStats } from "@/hooks/useStaffOverview";
import { HttpError } from "@/lib/api";

const MUTED = "text-(--color-text-secondary)";

const RANGES: {
  key: ModRange;
  label: string;
  period: ModPeriod;
}[] = [
  { key: "today", label: "Today", period: "day" },
  { key: "week", label: "Week", period: "week" },
  { key: "month", label: "Month", period: "month" },
  { key: "total", label: "Total", period: "month" },
];

const CURRENT_LABEL: Record<ModPeriod, string> = {
  day: "Today",
  week: "This week",
  month: "This month",
};

const PREVIOUS_LABEL: Record<ModPeriod, string> = {
  day: "Yesterday",
  week: "Last week",
  month: "Last month",
};

// adds up every type per point; stays null (no line) if no type has a value
function sum(values: (number | null)[]) {
  const known = values.filter((v) => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) : null;
}

function Comparison({
  graphs,
  period,
}: {
  graphs: ModStatsData["graphs"];
  period: ModPeriod;
}) {
  const stats = graphs.periods[period];
  const series = Object.values(stats.by_type);
  const points = (series[0]?.points ?? []).map((point, i) => ({
    label: point.label,
    current: sum(series.map((s) => s.points[i]?.current ?? null)),
    previous: sum(series.map((s) => s.points[i]?.previous ?? null)),
  }));

  const config = {
    current: {
      label: CURRENT_LABEL[period],
      color: "var(--color-primary)",
    },
    previous: {
      label: PREVIOUS_LABEL[period],
      color: "var(--color-text-secondary)",
    },
  } satisfies ChartConfig;

  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{CURRENT_LABEL[period]}’s activity</h3>

      <p className="flex items-baseline gap-2">
        <span className="text-2xl font-bold tabular-nums">
          {stats.current_total}
        </span>
        <span className={`text-sm ${MUTED}`}>
          vs {stats.previous_total} by this point{" "}
          {PREVIOUS_LABEL[period].toLowerCase()}
          {stats.change_pct !== null &&
            ` (${stats.change_pct > 0 ? "+" : ""}${stats.change_pct}%)`}
        </span>
      </p>

      {points.length ? (
        <ChartContainer config={config} className="h-48 w-full">
          <LineChart
            accessibilityLayer
            data={points}
            margin={{ left: 0, right: 8 }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              minTickGap={16}
            />
            <YAxis
              allowDecimals={false}
              width={28}
              tickLine={false}
              axisLine={false}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Line
              dataKey="previous"
              type="monotone"
              stroke="var(--color-previous)"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={false}
            />
            <Line
              dataKey="current"
              type="monotone"
              stroke="var(--color-current)"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      ) : (
        <p className={`text-center text-sm ${MUTED}`}>No actions to compare.</p>
      )}
    </section>
  );
}

function RangePanels({
  byType,
  value,
  onChange,
}: {
  byType: ModStatsData["by_type"];
  value: ModRange;
  onChange: (value: ModRange) => void;
}) {
  const rows = Object.entries(byType);

  return (
    <section className="space-y-2">
      <fieldset className="grid grid-cols-4 gap-2">
        <legend className="sr-only">Time range</legend>
        {RANGES.map(({ key, label }) => (
          <label
            key={key}
            className="flex min-w-0 cursor-pointer flex-col items-center rounded-xl border border-border bg-card py-2 transition-colors hover:bg-(--color-accent-light)/40 has-checked:border-(--color-primary) has-checked:bg-(--color-accent-light) has-focus-visible:ring-2 has-focus-visible:ring-(--color-primary)"
          >
            <input
              type="radio"
              name="mod-range"
              className="sr-only"
              checked={value === key}
              onChange={() => onChange(key)}
            />
            <span className="text-xl font-bold tabular-nums">
              {rows.reduce((total, [, counts]) => total + counts[key], 0)}
            </span>
            <span className={`text-xs ${MUTED}`}>{label}</span>
          </label>
        ))}
      </fieldset>

      <dl className="grid grid-cols-2 gap-x-4 px-1 sm:grid-cols-3">
        {rows.map(([type, counts]) => (
          <div
            key={type}
            className="flex justify-between gap-2 border-b border-border py-1.5 text-sm"
          >
            <dt className={`truncate capitalize ${MUTED}`}>{type}</dt>
            <dd className="font-semibold tabular-nums">{counts[value]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function StaffModStats({
  guildId,
  userId,
}: {
  guildId: string;
  userId: string;
}) {
  const { data, error, isPending } = useStaffModStats(guildId, userId);
  const [range, setRange] = useState<ModRange>("today");

  if (isPending) return <Skeleton className="h-80 rounded-xl" />;
  if (!data)
    return (
      <p role="alert" className="text-center">
        {error instanceof HttpError && error.status === 403
          ? "You don’t have permission to view these stats."
          : "Couldn’t load the mod stats."}
      </p>
    );

  return (
    <div className="space-y-4">
      <RangePanels byType={data.by_type} value={range} onChange={setRange} />
      <Comparison
        graphs={data.graphs}
        period={RANGES.find((r) => r.key === range)!.period}
      />
    </div>
  );
}
