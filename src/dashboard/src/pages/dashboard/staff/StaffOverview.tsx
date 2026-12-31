import { useParams } from "react-router";
import {
  CalendarXIcon,
  ShieldIcon,
  UserCheckIcon,
  UsersIcon,
  type Icon,
} from "@phosphor-icons/react";
import { Skeleton } from "@/components/ui/skeleton";
import StaffCard, { MUTED } from "@/components/staff/StaffCard";
import { HttpError } from "@/lib/api";
import { useStaffOverview } from "@/hooks/useStaffOverview";
import type { StaffGroup } from "@/hooks/types";
function StaffSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6"
      role="status"
      aria-label="Loading staff"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-5 w-56" />
      </div>
      {[2, 5, 5].map((cards, section) => (
        <div key={section} className="space-y-3">
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <Skeleton className="size-6 rounded" />
            <Skeleton className="h-6 w-32" />
          </div>
          <div className={GRID}>
            {Array.from({ length: cards }, (_, i) => (
              <div
                key={i}
                className="flex h-60 flex-col justify-end gap-2 rounded-2xl border border-border bg-card p-3 lg:h-86"
              >
                <Skeleton className="h-4 w-24 max-w-full" />
                <Skeleton className="h-3 w-20 max-w-full" />
                <div className="flex justify-between gap-2">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-4 w-20 self-center" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,11rem)] lg:grid-cols-[repeat(auto-fill,15rem)] lg:gap-4";

function RoleSection({
  group,
  guildId,
}: {
  group: StaffGroup;
  guildId: string;
}) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 border-b border-border pb-2 text-lg font-semibold">
        {group.role_icon_url ? (
          <img src={group.role_icon_url} alt="" className="size-6 rounded" />
        ) : (
          <ShieldIcon className="size-5 text-(--color-primary)" />
        )}
        {group.role_name ?? "Unknown role"}
        <span className={`text-sm font-normal ${MUTED}`}>
          {group.staff.length}
        </span>
      </h2>
      <div className={GRID}>
        {group.staff.map((entry) => (
          <StaffCard
            key={entry.staff.member.user.id}
            entry={entry}
            guildId={guildId}
          />
        ))}
      </div>
    </section>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: Icon;
  label: string;
  value: number;
}) {
  return (
    <p className={`flex items-center gap-1.5 text-sm ${MUTED}`}>
      <Icon className="size-4 shrink-0 text-(--color-primary)" />
      <span className="font-semibold text-(--color-text-primary)">{value}</span>
      {label}
    </p>
  );
}

export default function StaffOverview() {
  const { guildId } = useParams();
  const { data, error, isPending } = useStaffOverview(guildId);
  const counts = data?.counts.staff;
  const forbidden = error instanceof HttpError && error.status === 403;
  const filledRoles = (data?.roles ?? [])
    .filter((group) => group.staff.length > 0)
    .sort((a, b) => a.priority - b.priority);

  if (isPending) return <StaffSkeleton />;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
        <h1 className="text-2xl font-bold">Staff Overview</h1>
        {counts && (
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Stat icon={UsersIcon} label="Staff" value={counts.total} />
            <Stat icon={UserCheckIcon} label="Active" value={counts.active} />
            <Stat icon={CalendarXIcon} label="On leave" value={counts.loa} />
          </div>
        )}
      </header>

      {!data ? (
        <div className="space-y-3">
          <p>
            {forbidden
              ? "You don’t have permission to view this server’s staff."
              : "Couldn’t load the staff list."}
          </p>
        </div>
      ) : filledRoles.length ? (
        filledRoles.map((group) => (
          <RoleSection key={group.role_id} group={group} guildId={guildId!} />
        ))
      ) : (
        <p className={MUTED}>
          {data.roles.length
            ? "No one holds a staff role yet."
            : "No staff roles are set up for this server."}
        </p>
      )}
    </div>
  );
}
