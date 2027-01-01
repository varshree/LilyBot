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

function CardFooter({
  label,
  dirty,
  disabled,
  onSave,
  onReset,
  save,
}: {
  label: string;
  dirty: boolean;
  disabled: boolean;
  onSave: () => void;
  onReset: () => void;
  save: ReturnType<typeof useTicketSave>;
}) {
  return (
    <div className="mt-auto grid gap-2 border-t border-(--color-border) pt-4">
      <Status save={save} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {dirty && (
          <p className="mr-auto text-sm font-medium">Unsaved changes</p>
        )}
        <Button
          variant="secondary"
          size="sm"
          disabled={!dirty || save.isPending}
          onClick={onReset}
        >
          Reset
        </Button>
        <Button
          colorStyle="simple"
          size="sm"
          disabled={!dirty || disabled}
          onClick={onSave}
        >
          {label}
        </Button>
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
    <section className={`${card} flex min-w-0 flex-col gap-4`}>
      <h2 className="text-lg font-semibold">Designer</h2>
      <Row label="Title">
        <Input
          maxLength={256}
          value={panel.title ?? ""}
          onChange={(e) => change({ title: e.target.value })}
        />
      </Row>
      <Row label="Description">
        <Textarea
          className="field-sizing-fixed h-32 resize-none overflow-y-auto"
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
        <div className="flex items-center gap-2">
          <Input
            className="min-w-0 flex-1"
            type="url"
            maxLength={500}
            placeholder="https://..."
            value={panel.thumbnail_url ?? ""}
            onChange={(e) => {
              setFailed("");
              change({ thumbnail_url: e.target.value });
            }}
          />
          {url && !badUrl && (
            <img
              key={url}
              src={url}
              alt="Thumbnail preview"
              onError={() => setFailed(url)}
              className="size-11 shrink-0 rounded-lg border border-(--color-border) object-cover"
            />
          )}
        </div>
      </Row>
      {badUrl && (
        <p role="alert" className="text-sm text-destructive">
          {isWeb
            ? "That link didn’t load as an image."
            : "The link must start with https:// or http://."}
        </p>
      )}
      <CardFooter
        dirty={dirty}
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
  const key = (f: typeof form) =>
    JSON.stringify([f.logging, f.mode, [...f.staff].sort()]);
  const dirty = key(form) !== key(saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  return (
    <section className={`${card} flex min-w-0 flex-col gap-4`}>
      <h2 className="text-lg font-semibold">Configuration</h2>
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
        <ul
          aria-label="Selected roles"
          className="flex max-h-24 flex-wrap gap-2 overflow-y-auto"
        >
          {form.staff.map((id) => {
            const name = roles.find((r) => r.id === id)?.name ?? "Unknown role";
            return (
              <li key={id} className="max-w-full">
                <Button
                  variant="secondary"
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
      <CardFooter
        dirty={dirty}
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
    </section>
  );
}

export function PanelDesign({
  guildId,
  viewId,
  onDirty,
}: {
  guildId: string;
  viewId: string;
  onDirty: (dirty: boolean) => void;
}) {
  const base = `ticket/panels/${viewId}`;
  const panel = useTicketQuery<Panel>(guildId, base);
  const settings = useTicketQuery<Settings>(guildId, `${base}/settings`);
  const modes = useTicketQuery<Option[]>(guildId, "ticket/modes");
  const channels = useGuildChannels(guildId);
  const roles = useGuildRoles(guildId);
  const [designDirty, setDesignDirty] = useState(false);
  const [configDirty, setConfigDirty] = useState(false);
  useEffect(
    () => onDirty(designDirty || configDirty),
    [designDirty, configDirty, onDirty],
  );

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
      <div
        className="grid gap-4 md:grid-cols-2"
        role="status"
        aria-label="Loading panel"
      >
        <Skeleton className="h-[32rem] rounded-2xl" />
        <Skeleton className="h-[32rem] rounded-2xl" />
      </div>
    );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
      <AppearanceForm
        guildId={guildId}
        base={base}
        initial={panel.data}
        onDirty={setDesignDirty}
      />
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
  );
}
