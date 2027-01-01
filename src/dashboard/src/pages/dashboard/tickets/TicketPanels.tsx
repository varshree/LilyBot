import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { PlusIcon, QuestionIcon } from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Pick,
  Row,
  SideSheet,
  Status,
} from "@/components/tickets/TicketShared";
import { plainText } from "@/components/tickets/plainText";
import { useGuildChannels } from "@/hooks/useGuildChannels";
import { useTicketQuery, useTicketSave } from "@/hooks/useTickets";
import type { Option, Panel } from "@/hooks/types";

const GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,15rem)] sm:gap-4";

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
        shape="rounded"
        colorStyle="simple"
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
        <Button
          shape="rounded"
          variant="secondary"
          onClick={() => onOpen(createdId)}
        >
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
    <>
      {url && failed !== url ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          onError={() => setFailed(url)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 grid justify-center bg-(--color-accent-light) pt-6 text-(--color-text-secondary)">
          <QuestionIcon className="size-10" />
        </div>
      )}
    </>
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
        <div className={GRID}>
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="aspect-square rounded-2xl" />
          ))}
        </div>
      </main>
    );

  const { items, max_page } = panels.data;

  return (
    <main className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 p-4 md:p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Ticket panels</h1>
        <Button
          colorStyle="simple"
          shape="rounded"
          size="sm"
          onClick={() => setCreating(true)}
        >
          <PlusIcon />
          Create panel
        </Button>
      </header>

      {items.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No panels yet. Create a panel to get started.
        </p>
      ) : (
        <ul className={GRID}>
          {items.map((p) => {
            const title = plainText(p.title ?? "") || "Ticket panel";
            const channel = channels.data.find((c) => c.id === p.channel_id);
            return (
              <li key={p.id}>
                <Link
                  to={`/dashboard/guilds/${guildId}/ticket/${p.id}`}
                  aria-label={`Edit ${title}`}
                  className="relative block aspect-square overflow-hidden rounded-2xl border border-(--color-border) bg-(--color-surface) transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-accent)"
                >
                  <PanelThumbnail guildId={guildId} id={p.id} />
                  <div
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-(--color-surface) from-35% to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <h2 className="truncate font-semibold text-(--color-text-primary)">
                      {title}
                    </h2>
                    <p className="truncate text-sm text-(--color-text-secondary)">
                      {channel?.name ? `#${channel.name}` : "Hidden channel"}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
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
