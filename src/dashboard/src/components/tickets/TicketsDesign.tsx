import { useState } from "react";
import Button from "../button/Button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGuildChannels } from "@/hooks/useGuildChannels";
import { useGuildRoles } from "@/hooks/useGuildRoles";
import { useTicketQuery, useTicketSave } from "@/hooks/useTickets";
import type { Option, Panel, Settings } from "@/hooks/types";
import { DiscordEmbedEditor } from "./TicketComponentEditor";
import { SectionSelectPreview } from "./TicketSelectPreview";
import { card, Pick, RolePicker, Row, Status } from "./TicketShared";

function AppearanceForm({
  guildId,
  base,
  initial,
}: {
  guildId: string;
  base: string;
  initial: Panel;
}) {
  const [panel, setPanel] = useState(initial);
  const save = useTicketSave(guildId);
  const change = (patch: Partial<Panel>) => {
    setPanel((p) => ({ ...p, ...patch }));
    save.reset();
  };

  return (
    <section
      className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4`}
    >
      <div>
        <h3 className="font-semibold">Panel designer</h3>
        <p className="text-sm text-muted-foreground">
          Click any part of the message to edit it. Markdown works.
        </p>
      </div>
      <DiscordEmbedEditor panel={panel} onChange={change}>
        <SectionSelectPreview guildId={guildId} base={base} />
      </DiscordEmbedEditor>
      <Button
        className="justify-self-end"
        disabled={save.isPending || !panel.title?.trim()}
        onClick={() =>
          save.mutate({
            method: "PUT",
            path: base,
            body: {
              ...panel,
              description: panel.description || null,
              footer_text: panel.footer_text || null,
              thumbnail_url: panel.thumbnail_url?.trim() || null,
            },
          })
        }
      >
        Save design
      </Button>
      <Status save={save} />
    </section>
  );
}

function SettingsForm({
  guildId,
  base,
  initial,
  channels,
  roles,
  modes,
}: {
  guildId: string;
  base: string;
  initial: Settings;
  channels: Option[];
  roles: Option[];
  modes: Option[];
}) {
  const [logging, setLogging] = useState(initial.logging_channel_id ?? "");
  const [mode, setMode] = useState(initial.ticket_type);
  const [staff, setStaff] = useState(initial.staff_role_ids);
  const save = useTicketSave(guildId);
  const published = channels.find((c) => c.id === initial.channel_id)?.name;

  return (
    <section
      className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4`}
    >
      <h3 className="font-semibold">Panel configuration</h3>
      <p className="text-sm text-muted-foreground">
        Published in {published ? `#${published}` : "a channel you can't view"}
      </p>
      <Row label="Ticket mode">
        <Pick
          value={mode}
          onChange={setMode}
          options={modes}
          placeholder="How tickets are created"
        />
      </Row>
      <Row label="Logging channel">
        <Pick
          value={logging}
          onChange={setLogging}
          options={channels}
          placeholder="Select a channel"
        />
      </Row>
      <Row label="Higher staff roles">
        <RolePicker value={staff} onChange={setStaff} roles={roles} />
      </Row>
      <Button
        className="justify-self-end"
        disabled={save.isPending || !logging}
        onClick={() =>
          save.mutate({
            method: "PUT",
            path: `${base}/settings`,
            body: {
              logging_channel_id: logging,
              ticket_type: mode,
              staff_role_ids: staff,
            },
          })
        }
      >
        Save configuration
      </Button>
      <Status save={save} />
    </section>
  );
}

const VIEWS = [
  { id: "design", label: "Panel designer" },
  { id: "config", label: "Panel configuration" },
] as const;

export function PanelDesign({
  guildId,
  viewId,
}: {
  guildId: string;
  viewId: string;
}) {
  const base = `ticket/panels/${viewId}`;
  const panel = useTicketQuery<Panel>(guildId, base);
  const settings = useTicketQuery<Settings>(guildId, `${base}/settings`);
  const modes = useTicketQuery<Option[]>(guildId, "ticket/modes");
  const channels = useGuildChannels(guildId);
  const roles = useGuildRoles(guildId);
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("design");

  if ([panel, settings, modes, channels, roles].some((q) => q.isError))
    return <p role="alert">Couldn&apos;t load this panel. Reload the page.</p>;
  if (
    !panel.data ||
    !settings.data ||
    !modes.data ||
    !channels.data ||
    !roles.data
  )
    return (
      <div className="grid gap-4" role="status" aria-label="Loading panel">
        <Skeleton className="h-10 w-full" />
        <div className={`${card} grid gap-4`}>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-11 w-full max-w-md" />
          <Skeleton className="h-11 w-36 justify-self-end rounded-lg" />
        </div>
      </div>
    );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div
        role="tablist"
        aria-label="Panel settings"
        aria-orientation="horizontal"
        className="flex border-b border-(--color-border)"
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          const next = VIEWS.find((v) => v.id !== view)!.id;
          setView(next);
          e.currentTarget.querySelector<HTMLElement>(`#tab-${next}`)?.focus();
        }}
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            id={`tab-${v.id}`}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            aria-controls={`view-${v.id}`}
            tabIndex={view === v.id ? 0 : -1}
            onClick={() => setView(v.id)}
            className={`-mb-px flex-1 cursor-pointer border-b-2 px-2 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-(--color-accent) ${
              view === v.id
                ? "border-(--color-text-primary) text-(--color-text-primary)"
                : "border-transparent text-(--color-text-secondary) hover:text-(--color-text-primary)"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>
      {/* Both stay mounted so unsaved edits survive switching. */}
      <div
        id="view-design"
        role="tabpanel"
        aria-labelledby="tab-design"
        className="min-w-0"
        hidden={view !== "design"}
      >
        <AppearanceForm guildId={guildId} base={base} initial={panel.data} />
      </div>
      <div
        id="view-config"
        role="tabpanel"
        aria-labelledby="tab-config"
        className="min-w-0"
        hidden={view !== "config"}
      >
        <SettingsForm
          guildId={guildId}
          base={base}
          initial={settings.data}
          channels={channels.data}
          roles={roles.data}
          modes={modes.data}
        />
      </div>
    </div>
  );
}
