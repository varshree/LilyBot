import { useState } from "react";
import { useParams } from "react-router";
import { GearSixIcon, XIcon } from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import Select from "@/components/Select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGuildRoles } from "@/hooks/useGuildRoles";
import { useCommandRoles, useCommands } from "@/hooks/useCommands";
import type { CommandCategory, RoleChange } from "@/hooks/types";

const title = (s: string) =>
  s
    .split(/[_\s.]+/)
    .map((w) => (w === "loa" ? "LOA" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");

interface Target {
  heading: string;
  keys: string[];
  bulk: boolean;
}

const bulkTarget = (heading: string, cats: CommandCategory[]): Target => ({
  heading,
  bulk: true,
  keys: cats.flatMap((c) =>
    c.commands.filter((x) => !x.restrict).map((x) => x.key),
  ),
});

function RoleDialog({
  target,
  initial,
  inUse,
  saving,
  onSave,
  onClose,
}: {
  target: Target;
  initial: string[];
  inUse: string[];
  saving: boolean;
  onSave: (change: RoleChange) => Promise<unknown>;
  onClose: () => void;
}) {
  const { guildId } = useParams();
  const roles = useGuildRoles(guildId);
  const [mode, setMode] = useState("add");
  const [picked, setPicked] = useState(initial);
  const [error, setError] = useState("");
  const nameOf = (id: string) =>
    roles.data?.find((r) => r.id === id)?.name ?? `Role ${id}`;
  const choices =
    target.bulk && mode === "remove"
      ? inUse.map((id) => ({ id, name: nameOf(id) }))
      : (roles.data ?? []);

  const added = picked.filter((id) => !initial.includes(id));
  const removed = initial.filter((id) => !picked.includes(id));
  const changed = target.bulk ? picked.length : added.length + removed.length;

  const submit = async () => {
    setError("");
    try {
      await onSave({
        commands: target.keys,
        add: target.bulk ? (mode === "add" ? picked : []) : added,
        remove: target.bulk ? (mode === "remove" ? picked : []) : removed,
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save roles.");
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{target.heading}</DialogTitle>
          <DialogDescription>
            {target.bulk
              ? `Changes ${target.keys.length} commands. Their other roles stay as they are.`
              : "Choose which roles can use this command."}
          </DialogDescription>
        </DialogHeader>

        {target.bulk && (
          <Select
            aria-label="Bulk action"
            value={mode}
            onValueChange={(next) => {
              setMode(next);
              setPicked([]);
            }}
            options={[
              { value: "add", label: "Add roles" },
              { value: "remove", label: "Remove roles" },
            ]}
          />
        )}
        <Select
          aria-label="Add a role"
          value=""
          disabled={!roles.data}
          onValueChange={(id) => id && setPicked((p) => [...p, id])}
          options={[
            {
              value: "",
              label: roles.isLoading ? "Loading roles…" : "Pick a role…",
            },
            ...choices
              .filter((r) => !picked.includes(r.id))
              .map((r) => ({ value: r.id, label: r.name })),
          ]}
        />

        <div className="flex min-h-9 flex-wrap gap-2">
          {picked.map((id) => (
            <Button
              key={id}
              size="sm"
              variant="secondary"
              aria-label={`Remove ${nameOf(id)}`}
              onClick={() => setPicked((p) => p.filter((x) => x !== id))}
            >
              {nameOf(id)}
              <XIcon />
            </Button>
          ))}
          {!picked.length && (
            <p className="text-sm text-(--color-text-secondary)">
              No roles selected.
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}
        {roles.error && (
          <p role="alert" className="text-sm text-red-500">
            Couldn't load roles. Close and try again.
          </p>
        )}

        <DialogFooter>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" disabled={!changed || saving} onClick={submit}>
            {saving ? "Saving…" : "Save roles"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PermissionsView() {
  const { guildId } = useParams();
  const commands = useCommands();
  const assigned = useCommandRoles(guildId);
  const [group, setGroup] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState<Target | null>(null);
  const [search, setSearch] = useState("");

  if (commands.isLoading || assigned.isLoading)
    return (
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );

  if (!guildId || !commands.data || !assigned.data)
    return (
      <div className="flex flex-col items-start gap-3 p-4">
        <p>Couldn't load command permissions.</p>
        <Button
          size="sm"
          onClick={() => {
            commands.refetch();
            assigned.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );

  const all = commands.data;
  const saved = assigned.data;
  const groups = [...new Set(all.map((c) => c.id.split(".")[0]))];
  const term = search.trim().toLowerCase();

  const shown = all
    .filter((c) => group === "all" || c.id.split(".")[0] === group)
    .map((cat) => ({
      ...cat,
      commands: cat.commands.filter((c) =>
        `${c.name} ${title(c.name)} ${c.description}`
          .toLowerCase()
          .includes(term),
      ),
    }))
    .filter((cat) => cat.commands.length > 0);
  const chosen = all.filter((c) => selected.includes(c.id));

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-4 font-(family-name:--font-body) text-(--color-text-primary)">
      <header className="space-y-4">
        <h1 className="text-2xl font-semibold">Command permissions</h1>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            type="search"
            aria-label="Search commands"
            placeholder="Search by command name or description"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 rounded-xl border-(--color-border) bg-(--color-surface) sm:flex-1"
          />
          <Select
            aria-label="Filter by group"
            value={group}
            onValueChange={setGroup}
            className="h-11 sm:w-56 sm:shrink-0"
            options={[
              { value: "all", label: "All categories" },
              ...groups.map((g) => ({ value: g, label: title(g) })),
            ]}
          />
        </div>
      </header>

      {!shown.length && <p>No commands match your search or filter.</p>}

      {shown.map((cat) => (
        <section key={cat.id} className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2.5">
              <Checkbox
                checked={selected.includes(cat.id)}
                onCheckedChange={(on) =>
                  setSelected((s) =>
                    on === true
                      ? [...s, cat.id]
                      : s.filter((x) => x !== cat.id),
                  )
                }
              />
              <h2 className="text-lg font-semibold">{title(cat.id)}</h2>
            </label>
            <Button
              size="sm"
              variant="secondary"
              disabled={cat.commands.every((c) => c.restrict)}
              onClick={() => setTarget(bulkTarget(title(cat.id), [cat]))}
            >
              Bulk edit
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-(--color-border) bg-(--color-surface)">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-2/5 px-4 sm:w-1/4">Command</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-16">
                    <span className="sr-only">Settings</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cat.commands.map((c) => {
                  const count = saved[c.key]?.length ?? 0;
                  return (
                    <TableRow key={c.key}>
                      <TableCell className="px-4 py-3 whitespace-normal break-words">
                        <div className="font-medium">{title(c.name)}</div>
                        <div className="text-xs text-(--color-text-secondary)">
                          {c.restrict
                            ? "Restricted"
                            : count
                              ? `${count} ${count === 1 ? "role" : "roles"}`
                              : "No roles"}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-normal break-words text-(--color-text-secondary)">
                        {c.description || "No description"}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="w-9 px-0"
                          disabled={c.restrict}
                          aria-label={`Configure roles for ${title(c.name)}`}
                          onClick={() =>
                            setTarget({
                              heading: title(c.name),
                              keys: [c.key],
                              bulk: false,
                            })
                          }
                        >
                          <GearSixIcon />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </section>
      ))}

      {chosen.length > 0 && (
        <div className="sticky bottom-4 flex flex-wrap items-center justify-center gap-3 rounded-full border border-(--color-border) bg-(--color-surface) p-2 shadow-lg">
          <span className="text-sm">{chosen.length} selected</span>
          <Button
            size="sm"
            onClick={() =>
              setTarget(bulkTarget(`${chosen.length} categories`, chosen))
            }
          >
            Edit roles
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      )}

      {target && (
        <RoleDialog
          target={target}
          initial={target.bulk ? [] : (saved[target.keys[0]] ?? [])}
          inUse={[...new Set(target.keys.flatMap((k) => saved[k] ?? []))]}
          saving={assigned.isSaving}
          onSave={assigned.save}
          onClose={() => setTarget(null)}
        />
      )}
    </main>
  );
}

export default function CommandPermissions() {
  const { guildId } = useParams();
  return <PermissionsView key={guildId} />;
}
