import {
  CheckCircleIcon,
  ShieldIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PERIODS } from "@/hooks/types";
import { useStaffQuota } from "@/hooks/useStaffOverview";
import type { StaffQuotaData } from "@/hooks/types";
import { HttpError } from "@/lib/api";

const MUTED = "text-(--color-text-secondary)";
const GOOD = "bg-emerald-500/15 text-emerald-600";
const BAD = "bg-red-500/15 text-red-500";
const NEUTRAL = "bg-(--color-accent-light) text-(--color-text-primary)";

const STATUS: Record<StaffQuotaData["status"], [string, string]> = {
  pass: ["Passing", GOOD],
  fail: ["Failing", BAD],
  on_loa: ["On leave", NEUTRAL],
  retired: ["Retired", NEUTRAL],
  no_quota: ["No quota", NEUTRAL],
};

type Role = StaffQuotaData["evaluations"][number]["quota"]["role"];

function RoleName({ role }: { role: Role | null }) {
  return (
    <span className="flex min-w-0 items-center gap-2 font-semibold">
      {role?.role_icon_url ? (
        <img src={role.role_icon_url} alt="" className="size-5 shrink-0" />
      ) : (
        <ShieldIcon className="size-5 shrink-0 text-(--color-primary)" />
      )}
      <span className="truncate">{role?.role_name ?? "Unknown role"}</span>
    </span>
  );
}

function Meter({
  label,
  current,
  required,
}: {
  label: string;
  current: number;
  required: number;
}) {
  if (required <= 0) return null;
  return (
    <div className="space-y-1 text-sm">
      <div className="flex justify-between">
        <span className={MUTED}>{label}</span>
        <span className="tabular-nums">
          {current} / {required}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.min(current, required)}
        aria-valuemin={0}
        aria-valuemax={required}
        className="h-2 overflow-hidden rounded-full bg-(--color-accent-light)"
      >
        <div
          className="h-full rounded-full bg-(--color-accent)"
          style={{ width: `${Math.min(current / required, 1) * 100}%` }}
        />
      </div>
    </div>
  );
}

export default function StaffQuota({
  guildId,
  userId,
}: {
  guildId: string;
  userId: string;
}) {
  const { data, error, isPending } = useStaffQuota(guildId, userId);

  if (isPending) return <Skeleton className="h-40 rounded-xl" />;
  if (!data)
    return (
      <p role="alert" className="text-center">
        {error instanceof HttpError && error.status === 403
          ? "You don’t have permission to view this quota."
          : "Couldn’t load the quota."}
      </p>
    );

  const [label, tone] = STATUS[data.status];

  return (
    <div className="space-y-4">
      <Badge className={`rounded-full ${tone}`}>{label}</Badge>

      {data.evaluations.map((e) => (
        <Card key={e.quota.id} className="gap-3 p-3 shadow-none">
          <div className="flex items-center justify-between gap-2">
            <RoleName role={e.quota.role} />
            <span className={`text-xs ${MUTED}`}>
              {e.quota.check_by ? PERIODS[e.quota.check_by] : "No schedule"}
              {" · "}
              {Math.round(e.progress * 100)}%
            </span>
          </div>
          <Meter label="Messages" {...e.messages} />
          <Meter label="Mod Stats" {...e.mod_stats} />
          {e.failed_reasons.map((reason) => (
            <p key={reason} className="text-sm text-red-500">
              {reason}
            </p>
          ))}
        </Card>
      ))}

      <section className="space-y-2">
        <h3 className="font-semibold">History</h3>
        {data.history.length ? (
          <ul className="divide-y divide-border">
            {data.history.map((h) => {
              const passed = /pass/i.test(h.status);
              const Icon = passed ? CheckCircleIcon : XCircleIcon;
              const known = passed || /fail/i.test(h.status);
              return (
                <li key={h.id} className="flex items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <RoleName role={h.role} />
                    <p className={`text-xs ${MUTED}`}>
                      {h.period ? `${PERIODS[h.period]} · ` : ""}
                      {h.recorded_at
                        ? new Date(h.recorded_at).toLocaleDateString()
                        : "Unknown date"}
                    </p>
                  </div>
                  <Badge
                    className={`gap-1 rounded-full capitalize ${
                      known ? (passed ? GOOD : BAD) : NEUTRAL
                    }`}
                  >
                    {known && <Icon />}
                    {h.status.replace(/_/g, " ")}
                  </Badge>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={`text-sm ${MUTED}`}>No quota history yet.</p>
        )}
      </section>
    </div>
  );
}
