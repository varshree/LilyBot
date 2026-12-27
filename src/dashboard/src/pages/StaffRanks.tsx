import { useState } from "react";
import { useParams } from "react-router";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Shield,
  Trash2,
} from "lucide-react";
import AddRankDialog from "@/components/modals/AddRankDialogue";
import { Badge } from "@/components/ui/badge";
import Button from "@/components/button/Button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { HttpError } from "@/lib/api";
import {
  useSaveStaffRanks,
  useStaffRanks,
  type StaffRank,
} from "@/hooks/useStaffRanks";
import type { GuildRole } from "@/hooks/useGuildRoles";

const MUTED = "text-(--color-text-secondary)";
const ICON_BUTTON = "size-9 min-h-9 px-0 [&_svg]:size-4";

function RankIcon({ icon }: { icon: string | null }) {
  if (!icon) return <Shield className="size-7 text-(--color-primary)" />;
  if (icon.startsWith("http"))
    return <img src={icon} alt="" className="size-8 rounded" />;
  return <span className="text-2xl">{icon}</span>;
}

function RankNode({
  rank,
  index,
  total,
  disabled,
  added,
  onMove,
  onRemove,
}: {
  rank: StaffRank;
  index: number;
  total: number;
  disabled: boolean;
  added: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: rank.id, disabled });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative pb-5 last:pb-0 ${isDragging ? "z-10" : ""}`}
    >
      {index < total - 1 && (
        <span className="absolute bottom-0 left-1/2 h-5 w-0.5 bg-(--color-accent)" />
      )}
      <Card
        className={`flex-row items-center gap-2 bg-card p-2 sm:gap-3 sm:p-3 ${
          index === 0 ? "border-2 border-(--color-accent) ring-0" : ""
        } ${added ? "bg-(--color-accent-light)" : ""} ${
          isDragging ? "shadow-lg" : ""
        }`}
      >
        <button
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          disabled={disabled}
          aria-label={`Drag ${rank.name}`}
          className={`flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg active:cursor-grabbing ${MUTED}`}
        >
          <GripVertical className="size-5" />
        </button>
        <span className="flex size-10 shrink-0 items-center justify-center">
          <RankIcon icon={rank.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words sm:text-lg">{rank.name}</p>
          <Badge className="rounded-full bg-(--color-accent-light) text-(--color-text-primary)">
            Rank {index + 1}
          </Badge>
        </div>
        <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
          <Button
            variant="secondary"
            size="sm"
            className={ICON_BUTTON}
            aria-label={`Move ${rank.name} up`}
            disabled={disabled || index === 0}
            onClick={() => onMove(index, index - 1)}
          >
            <ChevronUp />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className={ICON_BUTTON}
            aria-label={`Move ${rank.name} down`}
            disabled={disabled || index === total - 1}
            onClick={() => onMove(index, index + 1)}
          >
            <ChevronDown />
          </Button>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className={ICON_BUTTON}
          aria-label={`Remove ${rank.name}`}
          disabled={disabled}
          onClick={() => onRemove(rank.id)}
        >
          <Trash2 className="text-destructive" />
        </Button>
      </Card>
    </li>
  );
}

function RankTree({ guildId }: { guildId: string }) {
  const { data, error, isPending, refetch } = useStaffRanks(guildId);
  const save = useSaveStaffRanks(guildId);
  const [draft, setDraft] = useState<{
    base: string;
    ranks: StaffRank[];
  } | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  if (isPending)
    return (
      <div className="space-y-5" role="status" aria-label="Loading ranks">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    );

  if (!data) {
    const forbidden = error instanceof HttpError && error.status === 403;
    return (
      <div className="space-y-3">
        <p>
          {forbidden
            ? "You don’t have permission to view ranks."
            : "Couldn’t load the ranks."}
        </p>
        {!forbidden && (
          <Button size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const ids = (list: StaffRank[]) => list.map((r) => r.id);
  const saved = ids(data);
  const base = saved.join();
  // Drop the draft if the saved ranks changed on the server.
  const ranks = draft?.base === base ? draft.ranks : data;
  const current = ids(ranks);
  const dirty = current.join() !== base;

  const added = current.filter((id) => !saved.includes(id)).length;
  const removed = saved.filter((id) => !current.includes(id)).length;
  const reordered =
    current.filter((id) => saved.includes(id)).join() !==
    saved.filter((id) => current.includes(id)).join();
  const summary = [
    added && `${added} added`,
    removed && `${removed} removed`,
    reordered && "order changed",
  ]
    .filter(Boolean)
    .join(", ");

  const update = (next: StaffRank[]) => {
    save.reset();
    setDraft({ base, ranks: next });
  };
  const move = (start: number, end: number) =>
    update(arrayMove(ranks, start, end));
  const remove = (id: string) => update(ranks.filter((r) => r.id !== id));
  const add = (roles: GuildRole[]) =>
    update([
      ...ranks,
      ...roles.map((r) => ({ id: r.id, name: r.name, icon: r.icon ?? null })),
    ]);
  const cancel = () => {
    save.reset();
    setDraft(null);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(
      ranks.findIndex((r) => r.id === active.id),
      ranks.findIndex((r) => r.id === over.id),
    );
  };

  return (
    <>
      <div className="flex justify-end">
        <AddRankDialog
          guildId={guildId}
          taken={current}
          disabled={save.isPending}
          onAdd={add}
        />
      </div>
      {!ranks.length && <p className={MUTED}>No staff ranks yet.</p>}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          items={ranks.map((r) => r.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol>
            {ranks.map((rank, i) => (
              <RankNode
                key={rank.id}
                rank={rank}
                index={i}
                total={ranks.length}
                disabled={save.isPending}
                added={!saved.includes(rank.id)}
                onMove={move}
                onRemove={remove}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      {dirty && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-end gap-2 rounded-xl border border-border bg-card p-3 shadow-lg">
          <p className="mr-auto text-sm" role="status">
            {save.isError ? "Couldn’t save. Try again." : `Save? ${summary}`}
          </p>
          <Button
            variant="secondary"
            size="sm"
            disabled={save.isPending}
            onClick={cancel}
          >
            Discard
          </Button>
          <Button
            size="sm"
            disabled={save.isPending}
            onClick={() =>
              save.mutate(ranks, { onSuccess: () => setDraft(null) })
            }
          >
            {save.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      )}
    </>
  );
}

export default function StaffRanks() {
  const { guildId } = useParams();

  return (
    <div className="mx-auto w-full max-w-xl space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">Staff Rank Overview</h1>
        <p className={MUTED}>
          Manage your server's staff rank hierarchy, with the highest rank at
          the top. Add, remove, or drag ranks to reorder them, then save your
          changes.
        </p>
      </header>
      <RankTree key={guildId} guildId={guildId!} />
    </div>
  );
}
