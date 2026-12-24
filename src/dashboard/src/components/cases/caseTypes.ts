import {
  Ban,
  Gavel,
  Lock,
  LockOpen,
  ShieldCheck,
  TriangleAlert,
  Volume2,
  VolumeX,
} from "lucide-react";

export const CASE_TYPES = {
  warn: {
    label: "Warning",
    icon: TriangleAlert,
    tone: "bg-amber-500/15 text-amber-600",
  },
  mute: {
    label: "Mute",
    icon: VolumeX,
    tone: "bg-violet-500/15 text-violet-500",
  },
  unmute: {
    label: "Unmute",
    icon: Volume2,
    tone: "bg-sky-500/15 text-sky-600",
  },
  quarantine: {
    label: "Quarantine",
    icon: Lock,
    tone: "bg-orange-500/15 text-orange-500",
  },
  quarantine_release: {
    label: "Quarantine release",
    icon: LockOpen,
    tone: "bg-teal-500/15 text-teal-600",
  },
  ban: { label: "Ban", icon: Ban, tone: "bg-red-500/15 text-red-500" },
  unban: {
    label: "Unban",
    icon: ShieldCheck,
    tone: "bg-emerald-500/15 text-emerald-600",
  },
};

export function getCaseType(type: string) {
  return (
    CASE_TYPES[type.toLowerCase() as keyof typeof CASE_TYPES] ?? {
      label: type,
      icon: Gavel,
      tone: "bg-(--color-accent-light) text-(--color-primary)",
    }
  );
}
