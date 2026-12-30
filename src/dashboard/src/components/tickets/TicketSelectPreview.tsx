import { useState } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTicketQuery } from "@/hooks/useTickets";
import type { Section } from "@/hooks/types";
import { DiscordText } from "./TicketShared";

export function SectionSelectPreview({
  guildId,
  base,
}: {
  guildId: string;
  base: string;
}) {
  // Same query as the Sections tab, so edits there show up here.
  const sections = useTicketQuery<Section[]>(guildId, `${base}/types`);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = sections.data?.find((s) => s.id === selectedId);
  const placeholder = sections.isError
    ? "Couldn't load sections"
    : !sections.data
      ? "Loading sections…"
      : sections.data.length
        ? "Select a category"
        : "No sections yet";

  return (
    <div className="mt-2 grid gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={!sections.data?.length}
          className="flex min-h-11 w-full max-w-md cursor-pointer items-center justify-between gap-2 rounded-lg border border-(--color-border) bg-(--color-bg) px-3 text-left text-(--color-text-secondary) focus-visible:outline-2 focus-visible:outline-(--color-accent) disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="min-w-0 truncate">
            {selected ? (
              <span className="text-(--color-text-primary)">
                <DiscordText
                  text={`${selected.emoji ?? ""} ${selected.label}`}
                />
              </span>
            ) : (
              placeholder
            )}
          </span>
          <CaretDownIcon className="size-4 shrink-0" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-72 overflow-y-auto border border-(--color-border) bg-(--color-surface) text-(--color-text-primary)">
          {sections.data?.map((s) => (
            <DropdownMenuItem
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className="cursor-pointer gap-3 py-2 focus:bg-(--color-accent-light) focus:text-(--color-text-primary)"
            >
              <span className="grid size-6 shrink-0 place-items-center">
                {s.emoji && <DiscordText text={s.emoji} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{s.label}</span>
                {s.description && (
                  <span className="block truncate text-xs text-(--color-text-secondary)">
                    {s.description}
                  </span>
                )}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {selected && (
        <p role="status" className="text-xs text-(--color-text-secondary)">
          Preview only. In Discord, choosing {selected.label} starts a ticket.
        </p>
      )}
    </div>
  );
}
