import { useState, type ReactNode } from "react";
import {
  ClockIcon,
  PencilSimpleIcon,
  TerminalIcon,
  CopyIcon,
  ShieldIcon,
  HardDrivesIcon,
} from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import type { User, Team } from "@/hooks/types";
import { cn } from "@/lib/utils";

type Props = {
  user: User;
  timezone?: string | null;
  prefix?: string | null;
  teams?: Team[];
  /** "Manage servers" tab content, shown on mobile only. */
  servers?: ReactNode;
};

const tabs = ["Overview", "Teams"] as const;
const mobileTabs = ["Manage servers", "Teams"] as const;

export default function ProfileCard({
  user,
  timezone,
  prefix,
  teams,
  servers,
}: Props) {
  const [mobileTab, setMobileTab] =
    useState<(typeof mobileTabs)[number]>("Manage servers");
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [teamId, setTeamId] = useState<Team["id"] | null>(null);
  const name = user.global_name ?? user.username;
  const accent =
    user.accent_color != null
      ? `#${user.accent_color.toString(16).padStart(6, "0")}`
      : "var(--color-accent)";

  const pills = [
    { icon: ClockIcon, label: "Timezone", value: timezone },
    { icon: TerminalIcon, label: "Prefix", value: prefix },
  ];

  const pillList = pills.map(({ icon: Icon, label, value }) => (
    <span
      key={label}
      title={label}
      className="flex min-w-0 items-center gap-2 rounded-full border border-(--color-border) bg-(--color-accent-light) px-4 py-1.5 text-sm font-medium text-(--color-text-primary) max-lg:gap-1.5 max-lg:px-2.5 max-lg:py-1 max-lg:text-xs"
    >
      <Icon size={16} aria-hidden className="shrink-0 text-(--color-primary)" />
      <span className="sr-only">{label}: </span>
      <span className="truncate">{value ?? "Not set"}</span>
    </span>
  ));

  return (
    <Card className="@container min-h-0 gap-0 overflow-hidden rounded-[2rem] border border-(--color-border) bg-(--color-surface) p-0 ring-0 max-lg:flex-[1_0_auto] max-lg:overflow-visible max-lg:rounded-none max-lg:border-0 max-lg:bg-transparent">
      <div
        className="relative h-[16svh] min-h-24 shrink-0 overflow-hidden max-lg:rounded-3xl lg:h-[18%] lg:min-h-0"
        style={{ backgroundColor: accent }}
      >
        {user.banner_url && (
          <img
            src={user.banner_url}
            alt=""
            className="size-full object-cover"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-(--color-bg) to-transparent to-50% lg:hidden"
        />
        <div className="absolute top-2 right-2 flex max-w-[calc(100%-1rem)] gap-1.5 lg:hidden">
          {pillList}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col items-center lg:min-h-0 lg:px-[7cqw] lg:pb-[7cqw]">
        <div className="relative -mt-[8svh] aspect-square w-[min(40cqw,16svh)] shrink-0 lg:-mt-10 lg:w-[min(46cqw,22svh)]">
          <Avatar
            className={cn(
              "size-full",
              !user.avatar_decoration &&
                "max-lg:ring-2 max-lg:ring-(--color-primary) max-lg:ring-offset-4 max-lg:ring-offset-(--color-surface)",
            )}
          >
            <AvatarImage src={user.avatar_url} alt={`${name}'s avatar`} />
            <AvatarFallback className="text-5xl">
              {name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {user.avatar_decoration && (
            <img
              src={user.avatar_decoration.asset}
              alt=""
              className="pointer-events-none absolute top-1/2 left-1/2 z-10 size-[120%] max-w-none -translate-x-1/2 -translate-y-1/2"
            />
          )}
        </div>

        <h2 className="mt-2 w-full shrink-0 truncate text-center text-[clamp(1.5rem,8cqw,2.25rem)] leading-tight font-semibold text-(--color-text-primary) lg:text-[clamp(2rem,11cqw,3.25rem)]">
          {name}
        </h2>
        <p className="w-full shrink-0 truncate text-center text-sm text-(--color-text-secondary) lg:text-[clamp(1rem,5cqw,1.35rem)]">
          @{user.username}
        </p>

        <div className="mt-2 hidden w-full shrink-0 border-b border-(--color-border) lg:flex">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "-mb-px flex-1 border-b-2 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-(--color-primary)",
                tab === t
                  ? "border-(--color-primary) text-(--color-text-primary)"
                  : "border-transparent text-(--color-text-secondary)",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div
          className={cn(
            "hidden w-full py-3 lg:block lg:min-h-0 lg:flex-1 lg:overflow-y-auto",
            tab !== "Overview" && "lg:hidden",
          )}
        >
          <div className="flex flex-wrap justify-between gap-2">{pillList}</div>
        </div>

        <div className="flex w-full shrink-0 gap-3 max-lg:mt-4 max-lg:*:h-10! max-lg:*:min-h-0! max-lg:*:max-h-10! max-lg:*:py-0! max-lg:*:min-w-0! max-lg:*:gap-1.5! max-lg:*:rounded-full! max-lg:*:px-2! max-lg:*:text-sm! max-lg:*:whitespace-nowrap *:justify-center! max-lg:[&_svg]:size-3.5 lg:order-last lg:*:h-14!">
          <Button
            onClick={() => {}}
            icon={<PencilSimpleIcon size={20} />}
            className="flex-1"
          >
            Edit profile
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              navigator.clipboard.writeText(
                `${window.location.origin}/users/${user.id}`,
              );
            }}
            icon={<CopyIcon size={20} />}
            className="flex-1"
          >
            Share profile
          </Button>
        </div>

        <div className="mt-4 flex w-full shrink-0 border-b border-(--color-border) lg:hidden">
          {mobileTabs.map((t) => (
            <Button
              key={t}
              variant="secondary"
              size="sm"
              aria-pressed={mobileTab === t}
              onClick={() => {
                setMobileTab(t);
                setTeamId(null);
              }}
              className={cn(
                "-mb-px flex-1 rounded-none border-0 border-b-2 bg-transparent shadow-none not-disabled:hover:translate-y-0 not-disabled:hover:bg-transparent",
                mobileTab === t
                  ? "border-(--color-primary)"
                  : "border-transparent text-(--color-text-secondary)",
              )}
            >
              {t}
            </Button>
          ))}
        </div>

        {mobileTab === "Manage servers" && (
          <div className="mt-4 w-full min-w-0 lg:hidden">{servers}</div>
        )}

        <section
          className={cn(
            "w-full min-w-0 max-lg:mt-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:py-3",
            mobileTab !== "Teams" && "max-lg:hidden",
            tab !== "Teams" && "lg:hidden",
          )}
        >
          {!teams?.length ? (
            <p className="text-center text-sm text-(--color-text-secondary)">
              {teams
                ? "You’re not staff in any server yet."
                : "Not loaded yet."}
            </p>
          ) : (
            <ul className="grid grid-cols-3 justify-items-center gap-y-5 lg:justify-items-stretch lg:gap-2 lg:grid-cols-2 lg:overflow-visible lg:pb-0">
              {teams.map(({ id, server, role, icon_url }, index) => (
                <li
                  key={id}
                  className="group relative min-w-0 shrink-0 max-lg:p-0.5 lg:w-auto lg:overflow-hidden lg:rounded-2xl lg:border lg:border-(--color-border) lg:bg-(--color-surface) lg:text-left lg:transition-colors lg:hover:border-(--color-primary)/40"
                >
                  {server.icon_url ? (
                    <img
                      src={server.icon_url}
                      alt=""
                      className="size-18 shrink-0 rounded-full border-2 border-(--color-primary) object-cover p-0.5 lg:h-28 lg:w-full lg:rounded-none lg:border-0 lg:p-0 lg:transition-transform lg:duration-300 lg:group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="grid size-18 shrink-0 place-items-center rounded-full border-2 border-(--color-primary) bg-(--color-accent-light) lg:h-28 lg:w-full lg:rounded-none lg:border-0">
                      <HardDrivesIcon
                        size={20}
                        aria-hidden
                        className="text-(--color-primary)"
                      />
                    </div>
                  )}

                  <div className="min-w-0 lg:mt-0 lg:flex lg:items-center lg:gap-2.5 lg:p-3">
                    <div className="absolute right-0 bottom-0 grid size-7 place-items-center overflow-hidden rounded-full border border-(--color-border) bg-(--color-surface) lg:static lg:size-9 lg:shrink-0 lg:rounded-xl lg:border-0 lg:bg-(--color-accent-light)">
                      {icon_url ? (
                        <img
                          src={icon_url}
                          alt=""
                          className="size-4 object-contain lg:size-5"
                        />
                      ) : (
                        <ShieldIcon
                          size={16}
                          aria-hidden
                          className="text-(--color-primary)"
                        />
                      )}
                    </div>

                    <div className="min-w-0 max-lg:hidden lg:flex-1">
                      <p className="truncate text-sm font-semibold text-(--color-text-primary)">
                        {server.name}
                      </p>
                      <p className="truncate text-xs text-(--color-text-secondary)">
                        {role ?? "Staff"}
                      </p>
                    </div>
                  </div>

                  {teamId === id && (
                    <div
                      role="tooltip"
                      className={cn(
                        "pointer-events-none absolute bottom-full z-20 mb-2 w-max max-w-44 rounded-xl border border-(--color-border) bg-(--color-surface) px-3 py-2 text-left shadow-lg lg:hidden",
                        index % 3 === 0
                          ? "left-0"
                          : index % 3 === 2
                            ? "right-0"
                            : "left-1/2 -translate-x-1/2",
                      )}
                    >
                      <p className="text-sm font-semibold text-(--color-text-primary)">
                        {role ?? "Staff"}
                      </p>
                      <p className="truncate text-xs text-(--color-text-secondary)">
                        {server.name}
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    aria-label={`${role ?? "Staff"}, ${server.name}`}
                    aria-pressed={teamId === id}
                    onBlur={() => setTeamId(null)}
                    onClick={() => setTeamId(teamId === id ? null : id)}
                    className="absolute inset-0 rounded-full aria-pressed:bg-(--color-primary)/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-primary) lg:hidden"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Card>
  );
}
