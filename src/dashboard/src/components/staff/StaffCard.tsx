import { useState } from "react";
import {
  CalendarDotsIcon,
  CalendarXIcon,
  GlobeIcon,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { StaffEntry } from "@/hooks/types";
import StaffProfile from "./StaffProfile";

const PILL =
  "h-6 min-w-0 gap-1 rounded-full border border-border bg-(--color-accent-light) px-2 text-[11px] text-(--color-text-primary) lg:h-7 lg:px-2.5 lg:text-sm";

// Discord serves small avatars by default; request a sharper one for the large photo.
function sharpAvatar(url: string) {
  if (!url.includes("cdn.discordapp.com")) return url;
  const next = new URL(url);
  next.searchParams.set("size", "512");
  return next.toString();
}
export const MUTED = "text-(--color-text-secondary)";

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

export default function StaffCard({
  entry,
  guildId,
}: {
  entry: StaffEntry;
  guildId: string;
}) {
  const [open, setOpen] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string>();
  const { staff } = entry;
  const { user } = staff.member;
  const tz = entry.timezone ?? user.timezone;
  const name = user.global_name ?? user.username ?? "Unknown user";
  const handle = user.username ? `@${user.username}` : `ID ${user.id}`;
  const avatar = staff.avatar_url ?? user.avatar_url ?? undefined;
  const away = staff.retired ? "Retired" : staff.on_loa ? "On leave" : null;
  const side = window.matchMedia("(min-width: 640px)").matches
    ? "right"
    : "bottom";

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        onClick={() => setOpen(true)}
        className="block h-auto w-full min-w-0 cursor-pointer rounded-2xl p-0 text-left font-normal whitespace-normal focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none"
      >
        <Card
          className={`relative h-60 justify-end gap-0 overflow-hidden rounded-2xl bg-card p-0 transition-shadow hover:shadow-lg lg:h-86 ${
            away ? "border-2 border-dashed border-(--color-accent) ring-0" : ""
          }`}
        >
          {avatar && avatar !== failedSrc ? (
            <img
              src={sharpAvatar(avatar)}
              alt=""
              loading="lazy"
              onError={() => setFailedSrc(avatar)}
              className={`absolute inset-x-0 top-0 aspect-square w-full object-cover [mask-image:linear-gradient(to_bottom,black_60%,transparent)] lg:[mask-image:linear-gradient(to_bottom,black_75%,transparent)] ${
                away ? "opacity-60 grayscale" : ""
              }`}
            />
          ) : (
            <span className="absolute inset-0 flex items-start justify-center bg-(--color-accent-light) pt-8 text-5xl font-semibold text-(--color-text-primary) lg:pt-16 lg:text-7xl">
              {[...name][0]}
            </span>
          )}

          {away && (
            <Badge className="absolute top-2 left-2 gap-1 rounded-full bg-(--color-primary) text-(--color-text-inverse) lg:top-3 lg:left-3 lg:h-7 lg:px-3 lg:text-sm">
              <CalendarXIcon className="size-3" />
              {away}
            </Badge>
          )}

          <div className="relative w-full min-w-0 space-y-1.5 p-2.5 lg:space-y-2 lg:p-3">
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm leading-tight font-semibold wrap-anywhere text-(--color-text-primary) lg:line-clamp-1 lg:text-xl lg:leading-7">
                {name}
              </p>
              <p
                className={`line-clamp-2 text-[11px] leading-4 wrap-anywhere lg:line-clamp-1 lg:text-base lg:leading-6 ${MUTED}`}
              >
                {handle}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <Badge variant="outline" className={`max-w-full ${PILL}`}>
                <GlobeIcon className="size-3 shrink-0" />
                <span className="truncate">
                  {tz ? zoneLabel(tz) : "Not set"}
                </span>
              </Badge>
              <p
                className={`flex items-center gap-1 text-[11px] whitespace-nowrap lg:text-sm ${MUTED}`}
              >
                <CalendarDotsIcon className="size-3 shrink-0 lg:size-4" />
                {formatJoined(staff.joined_on)}
              </p>
            </div>
          </div>
        </Card>
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side={side}
          aria-describedby={undefined}
          className={`gap-0 overflow-y-auto p-0 ${
            side === "bottom"
              ? "data-[side=bottom]:h-dvh max-h-dvh rounded-none"
              : "data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
          }`}
        >
          <SheetTitle className="sr-only">{name}’s profile</SheetTitle>
          <StaffProfile guildId={guildId} userId={user.id} />
        </SheetContent>
      </Sheet>
    </>
  );
}
