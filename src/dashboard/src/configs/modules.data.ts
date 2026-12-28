import {
  ClipboardTextIcon,
  CoinsIcon,
  LifebuoyIcon,
  ShieldIcon,
  TargetIcon,
  TrendUpIcon,
  UsersIcon,
  WrenchIcon,
  type Icon,
} from "@phosphor-icons/react";

export const HEADING = "Lily’s toolkit";
export const SUBHEADING = "Everything the bot can take off your hands,";

export interface Module {
  name: string;
  icon: Icon;
  color: string;
  description: string;
}

export const MODULES: Module[] = [
  {
    name: "Moderation",
    icon: ShieldIcon,
    color: "#c2621a",
    description: "Warn, mute, ban and quarantine, with every case on record.",
  },
  {
    name: "Ticketing System",
    icon: LifebuoyIcon,
    color: "#2f6fb0",
    description:
      "Organized and modular support tickets, with transcripts when tickets close.",
  },
  {
    name: "Staff Management",
    icon: UsersIcon,
    color: "#b8406a",
    description:
      "Staff Ranks, profiles, infractions and leave requests in one place.",
  },
  {
    name: "Staff Quotas",
    icon: TargetIcon,
    color: "#6a55c2",
    description:
      "Set role-based targets and track daily, weekly, and monthly progress.",
  },
  {
    name: "Applications",
    icon: ClipboardTextIcon,
    color: "#1f8580",
    description:
      "Create application forms and manage all submissions in one organized place on your server.",
  },
  {
    name: "Leveling",
    icon: TrendUpIcon,
    color: "#35804a",
    description: "Activity turns into levels, rank cards and rewards.",
  },
  {
    name: "Economy",
    icon: CoinsIcon,
    color: "#a87b0c",
    description: "A server currency your members can earn and spend.",
  },
  {
    name: "Utilities",
    icon: WrenchIcon,
    color: "#76608a",
    description: "Server settings, roles and everyday helper commands.",
  },
];
