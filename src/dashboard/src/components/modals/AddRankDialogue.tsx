import { useState } from "react";
import { CheckIcon, PlusIcon } from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useGuildRoles } from "@/hooks/useGuildRoles";
import type { GuildRole } from "@/hooks/types";

export default function AddRankDialog({
  guildId,
  taken,
  disabled,
  onAdd,
}: {
  guildId: string;
  taken: string[];
  disabled: boolean;
  onAdd: (roles: GuildRole[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const { data, isPending, isError, refetch } = useGuildRoles(guildId, open);

  const available = (data ?? [])
    .filter((r) => r.name !== "@everyone" && !taken.includes(r.id))
    .sort((a, b) => b.position - a.position);
  const shown = available.filter((r) =>
    r.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const show = () => {
    setSearch("");
    setPicked([]);
    setOpen(true);
  };

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        icon={<PlusIcon />}
        disabled={disabled}
        onClick={show}
      >
        Add rank
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>Add ranks</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="Search roles"
            aria-label="Search roles"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="max-h-[45vh] space-y-1 overflow-y-auto">
            {isError && !data ? (
              <Button variant="secondary" size="sm" onClick={() => refetch()}>
                Couldn’t load roles. Try again
              </Button>
            ) : isPending ? (
              <p className="text-sm">Loading roles…</p>
            ) : shown.length ? (
              shown.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={picked.includes(role.id)}
                  onClick={() => toggle(role.id)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-(--color-accent-light) aria-pressed:bg-(--color-accent-light)"
                >
                  {role.icon?.startsWith("http") ? (
                    <img src={role.icon} alt="" className="size-6 rounded" />
                  ) : (
                    <span className="w-6 text-center">{role.icon}</span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{role.name}</span>
                  {picked.includes(role.id) && <CheckIcon className="size-4" />}
                </button>
              ))
            ) : (
              <p className="text-sm">No roles to add.</p>
            )}
          </div>
          <DialogFooter>
            <Button
              disabled={!picked.length}
              size="sm"
              onClick={() => {
                onAdd(available.filter((r) => picked.includes(r.id)));
                setOpen(false);
              }}
            >
              Add {picked.length || ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
