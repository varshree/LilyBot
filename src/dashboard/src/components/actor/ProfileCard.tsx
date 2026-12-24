import { useState } from "react";
import { Clock, Pencil, Terminal, Copy, Shield, Server } from "lucide-react";
import Button from "@/components/button/Button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import type { User } from "@/hooks/useAuth";
import type { Team } from "@/hooks/useOverview";
import { cn } from "@/lib/utils";

type Props = {
  user: User;
  timezone?: string | null;
  prefix?: string | null;
  teams?: Team[];
};

const tabs = ["Overview", "Teams"] as const;

export default function ProfileCard({ user, timezone, prefix, teams }: Props) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const name = user.global_name ?? user.username;
  const accent =
    user.accent_color != null
      ? `#${user.accent_color.toString(16).padStart(6, "0")}`
      : "var(--color-accent)";

  const pills = [
    { icon: Clock, label: "Timezone", value: timezone },
    { icon: Terminal, label: "Prefix", value: prefix },
  ];

  return (
    <Card className="@container min-h-0 gap-0 overflow-hidden rounded-[2rem] border border-(--color-border) bg-(--color-surface) p-0 ring-0">
      {/* Banner: tall with a fade on mobile, a short strip on desktop */}
      <div
        className="relative h-56 shrink-0 lg:h-[18%]"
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
          className="absolute inset-0 bg-linear-to-t from-(--color-surface) to-transparent to-60% lg:hidden"
        />
      </div>

      <div className="flex flex-1 flex-col items-center min-w-0 px-3 pb-4 lg:min-h-0 lg:px-[7cqw] lg:pb-[7cqw]">
        <div className="relative -mt-28 aspect-square w-[min(52cqw,13rem)] shrink-0 lg:-mt-10 lg:w-[min(46cqw,22svh)]">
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

        <h2 className="mt-5 w-full truncate text-center text-[clamp(2rem,9cqw,2.5rem)] leading-tight font-semibold text-(--color-text-primary) lg:mt-2 lg:text-[clamp(2rem,11cqw,3.25rem)]">
          {name}
        </h2>
        <p className="w-full truncate text-center text-[clamp(1rem,5cqw,1.35rem)] text-(--color-text-secondary)">
          @{user.username}
        </p>

        {/* Tabs: desktop only. Mobile shows both sections at once. */}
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

        {/* Overview */}
        <div
          className={cn(
            "w-full py-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto",
            tab !== "Overview" && "lg:hidden",
          )}
        >
          <div className="flex flex-wrap justify-center gap-2 lg:justify-between">
            {pills.map(({ icon: Icon, label, value }) => (
              <span
                key={label}
                title={label}
                className="flex items-center gap-2 rounded-full border border-(--color-border) bg-(--color-accent-light) px-4 py-1.5 text-sm font-medium text-(--color-text-primary)"
              >
                <Icon
                  size={16}
                  aria-hidden
                  className="text-(--color-primary)"
                />
                <span className="sr-only">{label}: </span>
                {value ?? "Not set"}
              </span>
            ))}
          </div>
        </div>

        {/* Actions: under the pills on mobile, pinned to the bottom on desktop */}
        <div className="flex w-full shrink-0 gap-2 rounded-3xl border border-(--color-border) p-2 *:justify-center! max-lg:*:h-11! max-lg:*:min-w-0! max-lg:*:gap-1.5! max-lg:*:px-2! max-lg:*:text-sm! max-lg:*:whitespace-nowrap max-lg:[&_svg]:size-4 lg:order-last lg:gap-3 lg:rounded-none lg:border-0 lg:p-0 lg:*:h-14!">
          <Button
            onClick={() => {}}
            icon={<Pencil size={20} />}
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
            icon={<Copy size={20} />}
            className="flex-1"
          >
            Share profile
          </Button>
        </div>

        {/* Teams */}
        <section
          className={cn(
            "w-full min-w-0 pt-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:py-3",
            tab !== "Teams" && "lg:hidden",
          )}
        >
          <h3 className="mb-3 text-xl font-semibold text-(--color-text-primary) lg:hidden">
            Teams
          </h3>

          {!teams?.length ? (
            <p className="text-center text-sm text-(--color-text-secondary)">
              {teams
                ? "You’re not staff in any server yet."
                : "Not loaded yet."}
            </p>
          ) : (
            <ul className="flex gap-3 overflow-x-auto pb-1 lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0">
              {teams.map(({ id, server, role, icon_url }) => (
                <li
                  key={id}
                  className="group relative w-24 min-w-0 shrink-0 text-center lg:w-auto lg:overflow-hidden lg:rounded-2xl lg:border lg:border-(--color-border) lg:bg-(--color-surface) lg:text-left lg:transition-colors lg:hover:border-(--color-primary)/40"
                >
                  {server.icon_url ? (
                    <img
                      src={server.icon_url}
                      alt=""
                      className="mx-auto size-20 rounded-full border-2 border-(--color-primary) object-cover p-0.5 lg:h-28 lg:w-full lg:rounded-none lg:border-0 lg:p-0 lg:transition-transform lg:duration-300 lg:group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="mx-auto grid size-20 place-items-center rounded-full border-2 border-(--color-primary) bg-(--color-accent-light) lg:h-28 lg:w-full lg:rounded-none lg:border-0">
                      <Server
                        size={32}
                        aria-hidden
                        className="text-(--color-primary)"
                      />
                    </div>
                  )}

                  <div className="mt-2 min-w-0 lg:mt-0 lg:flex lg:items-center lg:gap-2.5 lg:p-3">
                    {/* Role icon: a badge on the circle on mobile */}
                    <div className="absolute top-13 right-1 grid size-7 place-items-center overflow-hidden rounded-full border border-(--color-border) bg-(--color-surface) lg:static lg:size-9 lg:shrink-0 lg:rounded-xl lg:border-0 lg:bg-(--color-accent-light)">
                      {icon_url ? (
                        <img
                          src={icon_url}
                          alt=""
                          className="size-4 object-contain lg:size-5"
                        />
                      ) : (
                        <Shield
                          size={16}
                          aria-hidden
                          className="text-(--color-primary)"
                        />
                      )}
                    </div>

                    <div className="min-w-0 lg:flex-1">
                      <p className="truncate text-sm font-semibold text-(--color-text-primary)">
                        {server.name}
                      </p>
                      <p className="truncate text-xs text-(--color-text-secondary)">
                        {role ?? "Staff"}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Card>
  );
}
