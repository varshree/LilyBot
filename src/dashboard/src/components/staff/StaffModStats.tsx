import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import Button from "../button/Button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ModPeriod, ModRange, ModStatsData } from "@/hooks/types";
import { useStaffModStats } from "@/hooks/useStaffOverview";
import { HttpError } from "@/lib/api";

const MUTED = "text-(--color-text-secondary)";

const PERIOD_OPTIONS: [ModPeriod, string][] = [
  ["day", "Today"],
  ["week", "Week"],
  ["month", "Month"],
];

const RANGE_OPTIONS: [ModRange, string][] = [
  ["today", "Today"],
  ["week", "Week"],
  ["month", "Month"],
  ["total", "Total"],
];

const PREVIOUS_LABEL: Record<ModPeriod, string> = {
  day: "Yesterday",
  week: "Last week",
  month: "Last month",
};

function Toggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [T, string][];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {options.map(([key, text]) => (
        <Button
          key={key}
          size="sm"
          variant={key === value ? "primary" : "secondary"}
          aria-pressed={key === value}
          className="flex-1 px-2"
          onClick={() => onChange(key)}
        >
          {text}
        </Button>
      ))}
    </div>
  );
}

// adds up every type per point; stays null (no line) if no type has a value
function sum(values: (number | null)[]) {
  const known = values.filter((v) => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) : null;
}

function Comparison({ graphs }: { graphs: ModStatsData["graphs"] }) {
  const [period, setPeriod] = useState<ModPeriod>("day");
  const stats = graphs.periods[period];
  const series = Object.values(stats.by_type);
  const points = (series[0]?.points ?? []).map((point, i) => ({
    label: point.label,
    current: sum(series.map((s) => s.points[i]?.current ?? null)),
    previous: sum(series.map((s) => s.points[i]?.previous ?? null)),
  }));

  const config = {
    current: {
      label: PERIOD_OPTIONS.find(([key]) => key === period)![1],
      color: "var(--color-primary)",
    },
    previous: {
      label: PREVIOUS_LABEL[period],
      color: "var(--color-text-secondary)",
    },
  } satisfies ChartConfig;

  return (
    <section className="space-y-3">
      <Toggle
        label="Chart period"
        options={PERIOD_OPTIONS}
        value={period}
        onChange={setPeriod}
      />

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
        <ChartContainer config={config} className="h-52 w-full">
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

function TypeTable({ byType }: { byType: ModStatsData["by_type"] }) {
  const [range, setRange] = useState<ModRange>("today");
  const rows = Object.entries(byType);

  return (
    <section className="space-y-3">
      <Toggle
        label="Table range"
        options={RANGE_OPTIONS}
        value={range}
        onChange={setRange}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([type, counts]) => (
            <TableRow key={type}>
              <TableCell className="capitalize">{type}</TableCell>
              <TableCell className="text-right tabular-nums">
                {counts[range]}
              </TableCell>
            </TableRow>
          ))}
          <TableRow className="font-semibold">
            <TableCell>All</TableCell>
            <TableCell className="text-right tabular-nums">
              {rows.reduce((total, [, counts]) => total + counts[range], 0)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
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
    <div className="space-y-6">
      <Comparison graphs={data.graphs} />
      <TypeTable byType={data.by_type} />
    </div>
  );
}
