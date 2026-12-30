import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  PencilSimpleIcon,
  PlusIcon,
  QuestionIcon,
} from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  card,
  DiscordText,
  Pick,
  Row,
  SideSheet,
  Status,
} from "@/components/tickets/TicketShared";
import { useGuildChannels } from "@/hooks/useGuildChannels";
import { useTicketQuery, useTicketSave } from "@/hooks/useTickets";
import type { Option, Panel } from "@/hooks/types";

type PanelPage = {
  items: { id: string; channel_id: string; title: string | null }[];
  page: number;
  max_page: number;
};

function CreatePanelForm({
  guildId,
  channels,
  modes,
  onOpen,
}: {
  guildId: string;
  channels: Option[];
  modes: Option[];
  onOpen: (id: string) => void;
}) {
  const [form, setForm] = useState({
    title: "Support Center",
    description: "Select a category below to open a ticket.",
    channel_id: "",
    logging_channel_id: "",
    ticket_type: modes[0]?.id ?? "",
  });
  const save = useTicketSave(guildId);
  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));
  const valid = Object.values(form).every((v) => v.trim());
  const createdId = save.data?.id;

  return (
    <div className="grid gap-4">
      <Row label="Title">
        <Input
          maxLength={256}
          value={form.title}
          onChange={(e) => set("title")(e.target.value)}
        />
      </Row>
      <Row label="Description">
        <Textarea
          maxLength={4000}
          value={form.description}
          onChange={(e) => set("description")(e.target.value)}
        />
      </Row>
      <Row label="Publish channel">
        <Pick
          value={form.channel_id}
          onChange={set("channel_id")}
          options={channels}
          placeholder="Select a channel"
        />
      </Row>
      <Row label="Logging channel">
        <Pick
          value={form.logging_channel_id}
          onChange={set("logging_channel_id")}
          options={channels}
          placeholder="Select a channel"
        />
      </Row>
      <Row label="Ticket mode">
        <Pick
          value={form.ticket_type}
          onChange={set("ticket_type")}
          options={modes}
          placeholder="How tickets are created"
        />
      </Row>
      <Button
        className="justify-self-end"
        disabled={!valid || save.isPending || save.isSuccess}
        onClick={() =>
          save.mutate(
            { method: "POST", path: "ticket/panels", body: form },
            {
              onSuccess: (data) => {
                if (data?.id && !data.warning) onOpen(data.id);
              },
            },
          )
        }
      >
        Create panel
      </Button>
      <Status save={save} />
      {createdId && save.data?.warning && (
        <Button variant="secondary" onClick={() => onOpen(createdId)}>
          Open panel
        </Button>
      )}
    </div>
  );
}

function PanelThumbnail({ guildId, id }: { guildId: string; id: string }) {
  // The list response has no thumbnail, so read it from the panel itself.
  const panel = useTicketQuery<Panel>(guildId, `ticket/panels/${id}`);
  const url = panel.data?.thumbnail_url;
  const [failed, setFailed] = useState("");

  return (
    <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-(--color-border) bg-(--color-accent-light) text-(--color-text-secondary)">
      {url && failed !== url ? (
        <img
          src={url}
          alt=""
          onError={() => setFailed(url)}
          className="size-full object-cover"
        />
      ) : (
        <QuestionIcon className="size-6" />
      )}
    </div>
  );
}

export default function TicketPanels() {
  const { guildId = "" } = useParams();
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const panels = useTicketQuery<PanelPage>(
    guildId,
    `ticket/panels?page=${page}`,
  );
  const channels = useGuildChannels(guildId);
  const modes = useTicketQuery<Option[]>(guildId, "ticket/modes");

  if (panels.isError || channels.isError || modes.isError)
    return (
      <p role="alert" className="p-6">
        Couldn&apos;t load ticket panels. Reload the page.
      </p>
    );
  if (!panels.data || !channels.data || !modes.data)
    return (
      <main
        className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 p-4 md:p-6"
        role="status"
        aria-label="Loading ticket panels"
      >
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={`${card} grid gap-4`}>
              <div className="flex items-center gap-3">
                <Skeleton className="size-14 shrink-0 rounded-xl" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </main>
    );

  const { items, max_page } = panels.data;

  return (
    <main className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 p-4 md:p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Ticket panels</h1>
        <Button size="sm" onClick={() => setCreating(true)}>
          <PlusIcon />
          Create panel
        </Button>
      </header>

      {items.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No panels yet. Create a panel to get started.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.id} className={`${card} flex flex-col gap-4`}>
              <div className="flex flex-1 items-center gap-3">
                <PanelThumbnail guildId={guildId} id={p.id} />
                <div className="min-w-0 flex-1">
                  <h2 className="line-clamp-2 break-words font-semibold">
                    <DiscordText text={p.title || "Ticket panel"} />
                  </h2>
                  <p className="truncate text-sm text-muted-foreground">
                    {channels.data.find((c) => c.id === p.channel_id)?.name
                      ? `#${channels.data.find((c) => c.id === p.channel_id)?.name}`
                      : "Hidden channel"}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                href={`/dashboard/guilds/${guildId}/ticket/${p.id}`}
              >
                <PencilSimpleIcon />
                Edit panel
              </Button>
            </li>
          ))}
        </ul>
      )}

      {max_page > 1 && (
        <nav className="flex items-center justify-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {max_page}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= max_page}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </nav>
      )}

      <SideSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Create panel"
      >
        <CreatePanelForm
          guildId={guildId}
          channels={channels.data}
          modes={modes.data}
          onOpen={(id) => navigate(`/dashboard/guilds/${guildId}/ticket/${id}`)}
        />
      </SideSheet>
    </main>
  );
}
