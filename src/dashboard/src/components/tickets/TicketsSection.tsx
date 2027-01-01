import { useCallback, useEffect, useState } from "react";
import {
  CaretRightIcon,
  GearSixIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import Button from "../button/Button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useGuildCategories } from "@/hooks/useGuildChannels";
import { useGuildRoles } from "@/hooks/useGuildRoles";
import { useTicketQuery, useTicketSave } from "@/hooks/useTickets";
import type {
  Field,
  FieldType,
  Option,
  Section,
  SectionDetail,
  SectionOptions,
} from "@/hooks/types";
import { EmojiField } from "@/components/tickets/EmojiField";
import { TabPanel, Tabs } from "./TicketTabs";
import { SectionWorkflow } from "./TicketsWorkflow";
import { FieldsEditor } from "./TicketsFieldEditor";
import {
  card,
  ConfirmDelete,
  DiscordText,
  FormSkeleton,
  IconAction,
  Modal,
  Pick,
  RolePicker,
  Row,
  Status,
} from "./TicketShared";

function NewSectionForm({
  guildId,
  base,
  categories,
  onCreated,
}: {
  guildId: string;
  base: string;
  categories: Option[];
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    label: "",
    description: "",
    emoji: "",
    channel_id: "",
    ticket_base_name: "",
  });
  const save = useTicketSave(guildId);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });
  const valid =
    form.label.trim() &&
    form.channel_id &&
    /^[a-z0-9_-]{1,32}$/.test(form.ticket_base_name);

  return (
    <div className="grid gap-4">
      <Row label="Label">
        <Input maxLength={80} value={form.label} onChange={set("label")} />
      </Row>
      <Row label="Description">
        <Input
          maxLength={100}
          value={form.description}
          onChange={set("description")}
        />
      </Row>
      <Row label="Emoji">
        <EmojiField
          allowServerEmoji
          value={form.emoji}
          onChange={(emoji) => setForm({ ...form, emoji })}
        />
      </Row>
      <Row label="Base name (used in channel names)">
        <Input
          maxLength={32}
          placeholder="support"
          value={form.ticket_base_name}
          onChange={set("ticket_base_name")}
        />
      </Row>
      <Row label="Category">
        <Pick
          value={form.channel_id}
          onChange={(channel_id) => setForm({ ...form, channel_id })}
          options={categories}
          placeholder="Select a category"
        />
      </Row>
      <Button
        shape="rounded"
        colorStyle="simple"
        className="justify-self-end"
        disabled={!valid || save.isPending || save.isSuccess}
        onClick={() =>
          save.mutate(
            {
              method: "POST",
              path: base,
              body: {
                ...form,
                description: form.description || null,
                emoji: form.emoji.trim() || null,
              },
            },
            {
              onSuccess: (data) => {
                if (!data?.warning) onCreated();
              },
            },
          )
        }
      >
        Add section
      </Button>
      <Status save={save} />
    </div>
  );
}

function EditSectionForm({
  guildId,
  path,
  detail,
  options,
  categories,
  roles,
  onDirty,
}: {
  onDirty: (dirty: boolean) => void;
  guildId: string;
  path: string;
  detail: SectionDetail;
  options: SectionOptions;
  categories: Option[];
  roles: Option[];
}) {
  const initialDetails = {
    label: detail.label ?? "",
    description: detail.description ?? "",
    emoji: detail.emoji ?? "",
    channel_id: detail.channel_id ?? "",
  };
  const [details, setDetails] = useState(initialDetails);
  const [form, setForm] = useState(options);
  const [saved, setSaved] = useState({ details: initialDetails, options });
  const detailsSave = useTicketSave(guildId);
  const optionsSave = useTicketSave(guildId);

  const set =
    (key: keyof typeof details) => (e: { target: { value: string } }) =>
      setDetails({ ...details, [key]: e.target.value });
  const detailsChanged =
    JSON.stringify(details) !== JSON.stringify(saved.details);
  const optionsChanged = JSON.stringify(form) !== JSON.stringify(saved.options);
  const changed = detailsChanged || optionsChanged;
  useEffect(() => onDirty(changed), [changed, onDirty]);
  const invalid =
    detailsChanged && (!details.label.trim() || !details.channel_id);
  const pending = detailsSave.isPending || optionsSave.isPending;

  const saveOptions = () => {
    if (!optionsChanged) return;
    optionsSave.mutate(
      {
        method: "PUT",
        path: `${path}/options`,
        body: { ...form, channel_emoji: form.channel_emoji?.trim() || null },
      },
      { onSuccess: () => setSaved((v) => ({ ...v, options: form })) },
    );
  };
  const submit = () => {
    detailsSave.reset();
    optionsSave.reset();
    if (!detailsChanged) return saveOptions();
    detailsSave.mutate(
      {
        method: "PUT",
        path,
        body: {
          ...details,
          description: details.description || null,
          emoji: details.emoji.trim() || null,
        },
      },
      {
        onSuccess: () => {
          setSaved((v) => ({ ...v, details }));
          saveOptions();
        },
      },
    );
  };

  const problem = [detailsSave, optionsSave].find(
    (x) => x.error || x.data?.warning,
  );
  const done = optionsSave.isSuccess ? optionsSave : detailsSave;

  return (
    <div className="grid content-start gap-4 sm:grid-cols-2">
      <Row label="Label">
        <Input maxLength={80} value={details.label} onChange={set("label")} />
      </Row>
      <Row label="Description">
        <Input
          maxLength={100}
          value={details.description}
          onChange={set("description")}
        />
      </Row>
      <Row label="Emoji">
        <EmojiField
          allowServerEmoji
          value={details.emoji}
          onChange={(emoji) => setDetails({ ...details, emoji })}
        />
      </Row>
      <Row label="Category">
        <Pick
          value={details.channel_id}
          onChange={(channel_id) => setDetails({ ...details, channel_id })}
          options={categories}
          placeholder="Select a category"
        />
      </Row>
      <Row label="Channel emoji">
        <EmojiField
          value={form.channel_emoji ?? ""}
          onChange={(channel_emoji) => setForm({ ...form, channel_emoji })}
        />
      </Row>
      <Row label="Ping roles">
        <RolePicker
          value={form.ping_role_ids}
          onChange={(ping_role_ids) => setForm({ ...form, ping_role_ids })}
          roles={roles}
        />
      </Row>
      {(
        [
          ["mention_staff_role", "Mention staff role"],
          ["claim_system", "Claim system"],
        ] as const
      ).map(([key, label]) => (
        <label
          key={key}
          className="flex min-h-10 items-center justify-between gap-3 text-sm"
        >
          {label}
          <Switch
            checked={form[key]}
            onCheckedChange={(on) => setForm({ ...form, [key]: on })}
          />
        </label>
      ))}
      {invalid && (
        <p className="text-sm text-destructive sm:col-span-2">
          Add a label and select a category to save these changes.
        </p>
      )}
      <Button
        colorStyle="simple"
        className="justify-self-end sm:col-span-2"
        disabled={!changed || invalid || pending}
        onClick={submit}
      >
        Save changes
      </Button>
      <div className="sm:col-span-2">
        {problem ? (
          <Status save={problem} />
        ) : (
          !changed && <Status save={done} />
        )}
      </div>
    </div>
  );
}

const LoadError = () => (
  <p role="alert">Couldn&apos;t load this section. Reload the page.</p>
);

function SectionEditor({
  guildId,
  base,
  id,
  categories,
  roles,
  onDirty,
}: {
  onDirty: (dirty: boolean) => void;
  guildId: string;
  base: string;
  id: string;
  categories: Option[];
  roles: Option[];
}) {
  const path = `${base}/${id}`;
  const detail = useTicketQuery<SectionDetail>(guildId, path);
  const options = useTicketQuery<SectionOptions>(guildId, `${path}/options`);
  if (detail.isError || options.isError) return <LoadError />;
  if (!detail.data || !options.data) return <FormSkeleton rows={5} />;
  return (
    <EditSectionForm
      guildId={guildId}
      path={path}
      detail={detail.data}
      options={options.data}
      categories={categories}
      roles={roles}
      onDirty={onDirty}
    />
  );
}

function SectionForms({
  guildId,
  path,
  onDirty,
}: {
  guildId: string;
  path: string;
  onDirty: (dirty: boolean) => void;
}) {
  const fields = useTicketQuery<Field[]>(guildId, path);
  const types = useTicketQuery<FieldType[]>(guildId, "ticket/types");
  if (fields.isError || types.isError) return <LoadError />;
  if (!fields.data || !types.data) return <FormSkeleton rows={3} />;
  return (
    <FieldsEditor
      guildId={guildId}
      path={path}
      initial={fields.data}
      types={types.data}
      onDirty={onDirty}
    />
  );
}

function SectionView({
  guildId,
  base,
  id,
  categories,
  roles,
  onDirty,
}: {
  guildId: string;
  base: string;
  id: string;
  categories: Option[];
  roles: Option[];
  onDirty: (id: string, dirty: boolean) => void;
}) {
  const [view, setView] = useState("form");
  const [formDirty, setFormDirty] = useState(false);
  const [configDirty, setConfigDirty] = useState(false);
  useEffect(
    () => onDirty(id, formDirty || configDirty),
    [id, formDirty, configDirty, onDirty],
  );
  const name = `section-${id}`;

  return (
    <div className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5`}>
      <Tabs
        name={name}
        label="Section settings"
        variant="segment"
        value={view}
        onChange={setView}
        tabs={[
          { id: "form", label: "Form", dirty: formDirty },
          { id: "config", label: "Configure", dirty: configDirty },
          { id: "workflow", label: "Workflow (WIP)" },
        ]}
      />
      <TabPanel name={name} id="form" value={view}>
        <SectionForms
          guildId={guildId}
          path={`${base}/${id}/fields`}
          onDirty={setFormDirty}
        />
      </TabPanel>
      <TabPanel name={name} id="config" value={view}>
        <SectionEditor
          guildId={guildId}
          base={base}
          id={id}
          categories={categories}
          roles={roles}
          onDirty={setConfigDirty}
        />
      </TabPanel>
      <TabPanel name={name} id="workflow" value={view}>
        <SectionWorkflow />
      </TabPanel>
    </div>
  );
}

export function PanelSections({
  guildId,
  viewId,
  onDirty,
}: {
  guildId: string;
  viewId: string;
  onDirty: (dirty: boolean) => void;
}) {
  const path = `ticket/panels/${viewId}/types`;
  const sections = useTicketQuery<Section[]>(guildId, path);
  const categories = useGuildCategories(guildId);
  const roles = useGuildRoles(guildId);
  const remove = useTicketSave(guildId);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dirty, setDirty] = useState(false);
  const markDirty = useCallback(
    (_id: string, next: boolean) => setDirty(next),
    [],
  );
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const back = () => {
    if (dirty && !window.confirm("Discard unsaved changes?")) return;
    setDirty(false);
    setOpenId(null);
  };
  const [deleting, setDeleting] = useState<Section | null>(null);

  if (sections.isError || categories.isError || roles.isError)
    return <p role="alert">Couldn&apos;t load sections. Reload the page.</p>;
  if (!sections.data || !categories.data || !roles.data)
    return (
      <div className="grid gap-4" role="status" aria-label="Loading sections">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-40 rounded-lg" />
        </div>
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );

  const count = sections.data.length;
  const term = query.trim().toLowerCase();
  const shown = sections.data.filter((s) =>
    `${s.label} ${s.description ?? ""}`.toLowerCase().includes(term),
  );
  const current = sections.data.find((s) => s.id === openId);
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      {current ? (
        <>
          <nav aria-label="Breadcrumb">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
              <li className="shrink-0">
                <button
                  type="button"
                  onClick={back}
                  className="min-h-10 cursor-pointer text-(--color-text-secondary) hover:text-(--color-text-primary) hover:underline focus-visible:outline-2 focus-visible:outline-(--color-accent)"
                >
                  All sections
                </button>
              </li>
              <li aria-hidden className="text-(--color-text-secondary)">
                <CaretRightIcon className="size-3.5 shrink-0" />
              </li>
              <li aria-current="page" className="truncate font-medium">
                {current.label}
              </li>
            </ol>
          </nav>
          <SectionView
            key={current.id}
            guildId={guildId}
            base={path}
            id={current.id}
            categories={categories.data}
            roles={roles.data}
            onDirty={markDirty}
          />
        </>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Sections</h2>
              <p className="text-sm text-muted-foreground">
                The ticket types members can open. {count} of 25 used.
              </p>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative min-w-0 flex-1 sm:w-64">
                <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Search sections"
                  placeholder="Search sections"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="h-10 pl-9"
                />
              </div>
              <Button
                colorStyle="simple"
                size="sm"
                disabled={count >= 25}
                onClick={() => setCreating(true)}
              >
                <PlusIcon />
                Add section
              </Button>
            </div>
          </div>
          <Table className="table-fixed">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="md:w-64">Section</TableHead>
                <TableHead className="hidden md:table-cell">
                  Description
                </TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((s) => (
                <TableRow key={s.id} className="hover:bg-transparent">
                  <TableCell className="py-3">
                    <div className="flex items-center gap-3">
                      {/* Dark tile so white server emoji stay visible. */}
                      <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-[color:light-dark(var(--color-text-primary),var(--color-accent-light))] text-[color:light-dark(var(--color-text-inverse),var(--color-text-primary))] sm:grid">
                        {s.emoji ? <DiscordText text={s.emoji} /> : "#"}
                      </span>
                      <p className="truncate font-medium" title={s.label}>
                        {s.label}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell
                    className="hidden truncate text-muted-foreground md:table-cell"
                    title={s.description ?? undefined}
                  >
                    {s.description || "No description"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <IconAction
                        label="Section settings"
                        onClick={() => setOpenId(s.id)}
                      >
                        <GearSixIcon />
                      </IconAction>
                      <IconAction
                        label="Delete section"
                        disabled={count <= 1 || remove.isPending}
                        onClick={() => setDeleting(s)}
                      >
                        <TrashIcon />
                      </IconAction>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {shown.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {count ? `No sections match "${query}".` : "No sections yet."}
            </p>
          )}
          <Status save={remove} />
        </div>
      )}
      {creating && (
        <Modal title="New section" onClose={() => setCreating(false)}>
          <NewSectionForm
            guildId={guildId}
            base={path}
            categories={categories.data}
            onCreated={() => setCreating(false)}
          />
        </Modal>
      )}
      <ConfirmDelete
        name={deleting?.label ?? null}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting)
            remove.mutate({ method: "DELETE", path: `${path}/${deleting.id}` });
          setDeleting(null);
        }}
      />
    </div>
  );
}
