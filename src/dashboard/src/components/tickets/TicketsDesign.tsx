import { useEffect, useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import Button from "../button/Button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useGuildChannels } from "@/hooks/useGuildChannels";
import { useGuildRoles } from "@/hooks/useGuildRoles";
import { useTicketQuery, useTicketSave } from "@/hooks/useTickets";
import type { Option, Panel, Settings } from "@/hooks/types";
import { card, Pick, Row, Status } from "./TicketShared";

function SaveBar({
  label,
  disabled,
  onSave,
  onReset,
  save,
}: {
  label: string;
  disabled: boolean;
  onSave: () => void;
  onReset: () => void;
  save: ReturnType<typeof useTicketSave>;
}) {
  return (
    <div className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-4">
      <div
        role="region"
        aria-label="Unsaved changes"
        className="grid w-full max-w-md gap-2 rounded-2xl border border-(--color-border) bg-(--color-surface) p-3 shadow-lg"
      >
        <Status save={save} />
        <div className="flex items-center justify-end gap-2">
          <p className="mr-auto text-sm font-medium">Unsaved changes</p>
          <Button
            variant="secondary"
            size="sm"
            disabled={save.isPending}
            onClick={onReset}
          >
            Reset
          </Button>
          <Button size="sm" disabled={disabled} onClick={onSave}>
            {label}
          </Button>
        </div>
      </div>
    </div>
  );
}

const toPanelBody = (p: Panel) => ({
  ...p,
  title: p.title ?? "",
  description: p.description || null,
  footer_text: p.footer_text || null,
  thumbnail_url: p.thumbnail_url?.trim() || null,
});

function AppearanceForm({
  guildId,
  base,
  initial,
  onDirty,
}: {
  guildId: string;
  base: string;
  initial: Panel;
  onDirty: (dirty: boolean) => void;
}) {
  const [saved, setSaved] = useState(initial);
  const [panel, setPanel] = useState(initial);
  const [failed, setFailed] = useState("");
  const save = useTicketSave(guildId);
  const change = (patch: Partial<Panel>) => {
    setPanel((p) => ({ ...p, ...patch }));
    if (!save.isPending) save.reset();
  };
  const dirty =
    JSON.stringify(toPanelBody(panel)) !== JSON.stringify(toPanelBody(saved));
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const url = panel.thumbnail_url?.trim() ?? "";
  const isWeb = /^https?:\/\//i.test(url);
  const badUrl = !!url && (!isWeb || failed === url);

  return (
    <section
      className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4`}
    >
      <Row label="Title">
        <Input
          maxLength={256}
          value={panel.title ?? ""}
          onChange={(e) => change({ title: e.target.value })}
        />
      </Row>
      <Row label="Description">
        <Textarea
          rows={5}
          maxLength={4000}
          value={panel.description ?? ""}
          onChange={(e) => change({ description: e.target.value })}
        />
      </Row>
      <Row label="Footer">
        <Input
          maxLength={2048}
          value={panel.footer_text ?? ""}
          onChange={(e) => change({ footer_text: e.target.value })}
        />
      </Row>
      <Row label="Thumbnail URL">
        <Input
          type="url"
          maxLength={500}
          placeholder="https://..."
          value={panel.thumbnail_url ?? ""}
          onChange={(e) => {
            setFailed("");
            change({ thumbnail_url: e.target.value });
          }}
        />
      </Row>
      {badUrl ? (
        <p role="alert" className="text-sm text-destructive">
          {isWeb
            ? "That link didn’t load as an image."
            : "The link must start with https:// or http://."}
        </p>
      ) : (
        url && (
          <img
            key={url}
            src={url}
            alt="Thumbnail preview"
            onError={() => setFailed(url)}
            className="size-24 rounded-xl border border-(--color-border) object-cover"
          />
        )
      )}
      {dirty ? (
        <SaveBar
          label="Save design"
          save={save}
          disabled={save.isPending || !panel.title?.trim() || badUrl}
          onReset={() => {
            setPanel(saved);
            setFailed("");
            save.reset();
          }}
          onSave={() =>
            save.mutate(
              { method: "PUT", path: base, body: toPanelBody(panel) },
              { onSuccess: () => setSaved(panel) },
            )
          }
        />
      ) : (
        <Status save={save} />
      )}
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
  onDirty,
}: {
  guildId: string;
  base: string;
  initial: Settings;
  channels: Option[];
  roles: Option[];
  modes: Option[];
  onDirty: (dirty: boolean) => void;
}) {
  const start = {
    logging: initial.logging_channel_id ?? "",
    mode: initial.ticket_type,
    staff: initial.staff_role_ids,
  };
  const [saved, setSaved] = useState(start);
  const [form, setForm] = useState(start);
  const save = useTicketSave(guildId);
  const published = channels.find((c) => c.id === initial.channel_id)?.name;
  const change = (patch: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...patch }));
    if (!save.isPending) save.reset();
  };
  // Role order doesn't matter when checking for changes.
  const key = (f: typeof form) =>
    JSON.stringify([f.logging, f.mode, [...f.staff].sort()]);
  const dirty = key(form) !== key(saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  return (
    <section
      className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4`}
    >
      <p className="text-sm text-muted-foreground">
        Published in {published ? `#${published}` : "a channel you can't view"}
      </p>
      <Row label="Ticket mode">
        <Pick
          value={form.mode}
          onChange={(mode) => change({ mode })}
          options={modes}
          placeholder="How tickets are created"
        />
      </Row>
      <Row label="Logging channel">
        <Pick
          value={form.logging}
          onChange={(logging) => change({ logging })}
          options={channels}
          placeholder="Select a channel"
        />
      </Row>
      <Row label="Higher staff roles">
        <Pick
          value=""
          onChange={(id) => id && change({ staff: [...form.staff, id] })}
          options={roles.filter((r) => !form.staff.includes(r.id))}
          placeholder="Add a role"
        />
      </Row>
      {form.staff.length > 0 && (
        <ul aria-label="Selected roles" className="flex flex-wrap gap-2">
          {form.staff.map((id) => {
            const name = roles.find((r) => r.id === id)?.name ?? "Unknown role";
            return (
              <li key={id} className="max-w-full">
                <Button
                  variant="secondary"
                  shape="rounded"
                  size="sm"
                  className="max-w-full px-3"
                  aria-label={`Remove ${name}`}
                  onClick={() =>
                    change({ staff: form.staff.filter((s) => s !== id) })
                  }
                >
                  <span className="truncate">{name}</span>
                  <XIcon />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {dirty ? (
        <SaveBar
          label="Save configuration"
          save={save}
          disabled={save.isPending || !form.logging}
          onReset={() => {
            setForm(saved);
            save.reset();
          }}
          onSave={() =>
            save.mutate(
              {
                method: "PUT",
                path: `${base}/settings`,
                body: {
                  logging_channel_id: form.logging,
                  ticket_type: form.mode,
                  staff_role_ids: form.staff,
                },
              },
              { onSuccess: () => setSaved(form) },
            )
          }
        />
      ) : (
        <Status save={save} />
      )}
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
  const [designDirty, setDesignDirty] = useState(false);
  const [configDirty, setConfigDirty] = useState(false);
  const unsaved = { design: designDirty, config: configDirty };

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
            {unsaved[v.id] && (
              <span className="ml-1.5 inline-block size-2 rounded-full bg-(--color-accent) align-middle">
                <span className="sr-only">Unsaved changes</span>
              </span>
            )}
          </button>
        ))}
      </div>
      <div
        id="view-design"
        role="tabpanel"
        aria-labelledby="tab-design"
        className="min-w-0"
        hidden={view !== "design"}
      >
        <AppearanceForm
          guildId={guildId}
          base={base}
          initial={panel.data}
          onDirty={setDesignDirty}
        />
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
          onDirty={setConfigDirty}
        />
      </div>
    </div>
  );
}
