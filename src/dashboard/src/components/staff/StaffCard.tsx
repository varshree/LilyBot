import { useState } from "react";
import {
  CalendarDotsIcon,
  CalendarXIcon,
  GlobeIcon,
} from "@phosphor-icons/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { StaffEntry } from "@/hooks/types";
import StaffProfile from "./StaffProfile";

const PILL =
  "gap-1 rounded-full border border-border bg-(--color-accent-light) text-(--color-text-primary)";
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block w-full min-w-0 cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none"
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
                <CalendarXIcon className="size-3" />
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
            <GlobeIcon className="size-3" />
            <span className="truncate">{tz ? zoneLabel(tz) : "Not set"}</span>
          </Badge>
          <p className={`flex items-center gap-1 text-xs lg:text-sm ${MUTED}`}>
            <CalendarDotsIcon className="size-3 lg:size-4" />
            {formatJoined(staff.joined_on)}
          </p>
        </Card>
      </button>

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
