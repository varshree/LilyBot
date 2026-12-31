import { useEffect, useRef, useState } from "react";
import {
  ClockIcon,
  ShieldIcon,
  TerminalWindowIcon,
} from "@phosphor-icons/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStaffMember } from "@/hooks/useStaffOverview";
import StaffInfractions from "./StaffInfractions";
import StaffModStats from "./StaffModStats";
import StaffQuota from "./StaffQuota";

function RoleIcon({ name, icon }: { name: string; icon?: string | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <span
      ref={ref}
      className="relative inline-flex shrink-0"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
    >
      <Button
        type="button"
        variant="ghost"
        aria-label={`Role: ${name}`}
        className="size-8 p-0"
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {icon ? (
          <img src={icon} alt="" className="size-6" />
        ) : (
          <ShieldIcon className="size-6! text-(--color-primary)" />
        )}
      </Button>
      {open && (
        <span
          role="tooltip"
          className="absolute right-0 bottom-full z-10 mb-1 w-max max-w-48 rounded-md bg-(--color-text-primary) px-2.5 py-1 text-xs font-medium text-(--color-text-inverse) shadow-md"
        >
          {name}
        </span>
      )}
    </span>
  );
}

export default function StaffProfile({
  guildId,
  userId,
}: {
  guildId: string;
  userId: string;
}) {
  const { data, isPending } = useStaffMember(guildId, userId);

  if (isPending) return <Skeleton className="m-4 h-96 rounded-xl" />;
  if (!data)
    return (
      <p role="alert" className="p-6">
        Couldn’t load this profile.
      </p>
    );

  const { staff, role_ids } = data;
  const { user, prefix } = staff.member;
  const name = user.global_name ?? user.username ?? "Unknown user";
  const avatar = staff.avatar_url ?? user.avatar_url ?? undefined;
  const tz = data.timezone ?? user.timezone;
  const can = data.permissions;

  const firstTab = can?.mod_stats
    ? "mod_stats"
    : can?.infraction_show
      ? "infractions"
      : can?.quota_history
        ? "quota"
        : null;

  return (
    <div className="space-y-4 px-4 pt-12 pb-6">
      <header className="flex items-center gap-5 px-2 py-2 sm:gap-8">
        <div className="relative size-28 shrink-0 sm:size-40">
          <Avatar className="size-full">
            <AvatarImage src={avatar} alt="" />
            <AvatarFallback className="text-4xl">{[...name][0]}</AvatarFallback>
          </Avatar>
          {user.avatar_decoration_url && (
            <img
              src={user.avatar_decoration_url}
              alt=""
              className="pointer-events-none absolute inset-0 size-full scale-[1.2]"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <h2 className="line-clamp-2 min-w-0 text-2xl font-bold wrap-anywhere sm:text-3xl">
              {name}
            </h2>
            {role_ids.map((role) => (
              <RoleIcon key={role.id} name={role.name} icon={role.icon_url} />
            ))}
          </div>
          <p className="truncate text-sm text-(--color-text-secondary) sm:text-base">
            {user.username ? `@${user.username}` : `ID ${user.id}`}
          </p>

          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
            <li className="flex min-w-0 items-center gap-1.5" title="Timezone">
              <ClockIcon
                weight="fill"
                className="size-4 shrink-0 text-(--color-primary)"
              />
              <span className="sr-only">Timezone:</span>
              <span className="truncate">{tz ?? "Not set"}</span>
            </li>
            <li className="flex min-w-0 items-center gap-1.5" title="Prefix">
              <TerminalWindowIcon
                weight="fill"
                className="size-4 shrink-0 text-(--color-primary)"
              />
              <span className="sr-only">Prefix:</span>
              <span className="truncate">{prefix ?? "?"}</span>
            </li>
          </ul>
        </div>
      </header>

      {firstTab && (
        <Tabs defaultValue={firstTab}>
          <TabsList variant="line" className="w-full overflow-x-auto">
            {can?.mod_stats && (
              <TabsTrigger value="mod_stats">Mod Stats</TabsTrigger>
            )}
            {can?.infraction_show && (
              <TabsTrigger value="infractions">Infractions</TabsTrigger>
            )}
            {can?.quota_history && (
              <TabsTrigger value="quota">Quota</TabsTrigger>
            )}
          </TabsList>
          {can?.mod_stats && (
            <TabsContent value="mod_stats" className="min-w-0 pt-2">
              <StaffModStats guildId={guildId} userId={userId} />
            </TabsContent>
          )}
          {can?.infraction_show && (
            <TabsContent value="infractions" className="min-w-0 pt-2">
              <StaffInfractions guildId={guildId} userId={userId} />
            </TabsContent>
          )}
          {can?.quota_history && (
            <TabsContent value="quota" className="pt-2">
              <StaffQuota guildId={guildId} userId={userId} />
            </TabsContent>
          )}
        </Tabs>
      )}
    </div>
  );
}
