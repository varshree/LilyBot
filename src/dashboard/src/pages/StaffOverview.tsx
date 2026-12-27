import { Link, useParams } from "react-router";
import {
  CalendarDays,
  CalendarOff,
  Globe,
  Shield,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { HttpError } from "@/lib/api";
import {
  useStaffOverview,
  type StaffEntry,
  type StaffGroup,
} from "@/hooks/useStaffOverview";

function StaffSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6"
      role="status"
      aria-label="Loading staff"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-44" />
      </div>
      <div className="grid max-w-2xl grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl lg:h-32" />
        ))}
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
                className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card px-3 py-4 lg:gap-3 lg:py-8"
              >
                <Skeleton className="size-16 rounded-full lg:size-36" />
                <Skeleton className="h-4 w-24 max-w-full" />
                <Skeleton className="h-3 w-20 max-w-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-3 w-24 max-w-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const staffUrl = (guildId: string, userId: string) =>
  `/dashboard/guilds/${guildId}/staff/${userId}`;

const GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] lg:gap-4";
const PILL =
  "gap-1 rounded-full border border-border bg-(--color-accent-light) text-(--color-text-primary)";
const MUTED = "text-(--color-text-secondary)";

// Handles "10/01/2025" and "01.01.2024" (day first).
function formatJoined(value: string | null) {
  if (!value) return "Unknown";
  const [d, m, y] = value.split(/[./-]/).map(Number);
  if (!d || !m || !y) return value;
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const zoneLabel = (tz: string) => tz.split("/").pop()!.replace(/_/g, " ");

function StaffCard({ entry, guildId }: { entry: StaffEntry; guildId: string }) {
  const { staff } = entry;
  const { user } = staff.member;
  const tz = entry.timezone ?? user.timezone;
  const name = user.global_name ?? user.username ?? "Unknown user";
  const handle = user.username ? `@${user.username}` : `ID ${user.id}`;
  const avatar = staff.avatar_url ?? user.avatar_url ?? undefined;
  const away = staff.retired ? "Retired" : staff.on_loa ? "On leave" : null;

  return (
    <Link
      to={staffUrl(guildId, user.id)}
      className="block min-w-0 rounded-xl focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none"
    >
      <Card
        className={`h-full items-center gap-2 bg-card px-3 py-4 text-center transition-colors hover:bg-(--color-accent-light)/40 lg:gap-3 lg:py-8 ${
          away ? "border-2 border-dashed border-(--color-accent) ring-0" : ""
        }`}
      >
        <div className="relative">
          <Avatar
            className={`size-16 lg:size-36 ${away ? "opacity-60 grayscale" : ""}`}
          >
            <AvatarImage src={avatar} alt="" />
            <AvatarFallback className="lg:text-4xl">
              {[...name][0]}
            </AvatarFallback>
          </Avatar>
          {away && (
            <Badge className="absolute -bottom-2 left-1/2 -translate-x-1/2 gap-1 rounded-full border-2 border-(--color-surface) bg-(--color-primary) whitespace-nowrap text-(--color-text-inverse) lg:h-7 lg:px-3 lg:text-sm">
              <CalendarOff className="size-3" />
              {away}
            </Badge>
          )}
        </div>
        <div className="w-full min-w-0">
          <p className="truncate font-semibold lg:text-xl">{name}</p>
          <p className={`truncate text-sm lg:text-base ${MUTED}`}>{handle}</p>
        </div>
        <Badge
          variant="outline"
          className={`max-w-full lg:h-7 lg:px-3 lg:text-sm lg:[&>svg]:size-3.5! ${PILL}`}
        >
          <Globe className="size-3" />
          <span className="truncate">{tz ? zoneLabel(tz) : "Not set"}</span>
        </Badge>
        <p className={`flex items-center gap-1 text-xs lg:text-sm ${MUTED}`}>
          <CalendarDays className="size-3 lg:size-4" />
          {formatJoined(staff.joined_on)}
        </p>
      </Card>
    </Link>
  );
}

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
          <Shield className="size-5 text-(--color-primary)" />
        )}
        {group.role_name ?? "Unknown role"}
        <span className={`text-sm font-normal ${MUTED}`}>
          {group.staff.length}
        </span>
      </h2>
      {group.staff.length ? (
        <div className={GRID}>
          {group.staff.map((entry) => (
            <StaffCard
              key={entry.staff.member.user.id}
              entry={entry}
              guildId={guildId}
            />
          ))}
        </div>
      ) : (
        <p className={`text-sm ${MUTED}`}>No one holds this role yet.</p>
      )}
    </section>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
}) {
  return (
    <Card className="items-center gap-1 border border-border bg-card px-2 py-4 text-center ring-0 lg:py-6">
      <p className="text-3xl font-bold lg:text-5xl">{value}</p>
      <p className={`flex items-center gap-1.5 text-sm lg:text-lg ${MUTED}`}>
        <Icon className="size-4 shrink-0 text-(--color-primary) lg:size-5" />
        {label}
      </p>
    </Card>
  );
}

export default function StaffOverview() {
  const { guildId } = useParams();
  const { data, error, isPending } = useStaffOverview(guildId);
  const counts = data?.counts.staff;
  const forbidden = error instanceof HttpError && error.status === 403;

  if (isPending) return <StaffSkeleton />;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">Staff overview</h1>
      </header>

      {counts && (
        <div className="grid max-w-2xl grid-cols-3 gap-3">
          <StatCard icon={Users} label="Staff" value={counts.total} />
          <StatCard icon={UserCheck} label="Active" value={counts.active} />
          <StatCard icon={CalendarOff} label="On leave" value={counts.loa} />
        </div>
      )}

      {!data ? (
        <div className="space-y-3">
          <p>
            {forbidden
              ? "You don’t have permission to view this server’s staff."
              : "Couldn’t load the staff list."}
          </p>
        </div>
      ) : data.roles.length ? (
        [...data.roles]
          .sort((a, b) => a.priority - b.priority)
          .map((group) => (
            <RoleSection key={group.role_id} group={group} guildId={guildId!} />
          ))
      ) : (
        <p className={MUTED}>No staff roles are set up for this server.</p>
      )}
    </div>
  );
}
