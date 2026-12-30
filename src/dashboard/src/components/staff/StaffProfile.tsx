import {
  ClockIcon,
  ShieldIcon,
  TerminalWindowIcon,
} from "@phosphor-icons/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useStaffMember } from "@/hooks/useStaffOverview";
import StaffInfractions from "./StaffInfractions";
import StaffModStats from "./StaffModStats";
import StaffQuota from "./StaffQuota";

const PILL =
  "h-8 gap-2 rounded-full border border-border bg-(--color-accent-light) px-4 text-sm text-(--color-text-primary) [&>svg]:size-4!";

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

  return (
    <div className="pb-6">
      {user.banner_url ? (
        <img
          src={user.banner_url}
          alt=""
          className="h-36 w-full object-cover"
        />
      ) : (
        <div className="h-36 bg-(--color-text-primary)/80" />
      )}

      <div className="relative mx-auto -mt-16 size-40">
        <Avatar className="size-40">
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

      <div className="mt-5 px-6 text-center">
        <h2 className="flex items-center justify-center gap-2 text-3xl font-bold">
          <span className="truncate">{name}</span>
          <TooltipProvider>
            {role_ids.map((role) => (
              <Tooltip key={role.id}>
                <TooltipTrigger
                  type="button"
                  aria-label={role.name}
                  className="shrink-0"
                >
                  {role.icon_url ? (
                    <img src={role.icon_url} alt="" className="size-7" />
                  ) : (
                    <ShieldIcon className="size-6 text-(--color-primary)" />
                  )}
                </TooltipTrigger>
                <TooltipContent>{role.name}</TooltipContent>
              </Tooltip>
            ))}
          </TooltipProvider>
        </h2>
        <p className="truncate text-(--color-text-secondary)">
          {user.username ? `@${user.username}` : `ID ${user.id}`}
        </p>
      </div>

      <Tabs defaultValue="overview" className="mt-4 px-6">
        <TabsList variant="line" className="w-full overflow-x-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          {can?.mod_stats && (
            <TabsTrigger value="mod_stats">Mod Stats</TabsTrigger>
          )}
          {can?.infraction_show && (
            <TabsTrigger value="infractions">Infractions</TabsTrigger>
          )}
          {can?.quota_history && <TabsTrigger value="quota">Quota</TabsTrigger>}
        </TabsList>
        <TabsContent
          value="overview"
          className="flex justify-between gap-2 pt-2"
        >
          <Badge className={PILL}>
            <ClockIcon weight="fill" />
            {tz ?? "Not set"}
          </Badge>
          <Badge className={PILL}>
            <TerminalWindowIcon weight="fill" />
            {prefix ?? "?"}
          </Badge>
        </TabsContent>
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
    </div>
  );
}
