import { useEffect, useState } from "react";
import { PencilSimpleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import Button from "../button/Button";
import { Input } from "@/components/ui/input";
import { useTicketSave } from "@/hooks/useTickets";
import type { Field, FieldType } from "@/hooks/types";
import { IconAction, Pick, Row, Status } from "./TicketShared";

const TEXT = ["short", "long", "member", "guild_invite"];
const LIMITS: Record<string, [number, number]> = {
  selector: [2, 25],
  radio_option: [2, 10],
  check_box: [1, 10],
};
const clean = (options: string[]) => [
  ...new Set(options.map((o) => o.trim()).filter(Boolean)),
];

function problem(f: Field) {
  if (!f.label.trim()) return "Every field needs a question name.";
  if (
    TEXT.includes(f.type) &&
    !(Number(f.length ?? 100) >= 1 && Number(f.length ?? 100) <= 4000)
  )
    return "Max length must be 1-4000.";
  const limit = LIMITS[f.type];
  if (!limit) return null;
  const count = clean(f.options).length;
  if (count < limit[0] || count > limit[1])
    return `"${f.label}" needs ${limit[0]}-${limit[1]} unique options.`;
  if (clean(f.options).some((o) => o.length > 100))
    return "Options can be up to 100 characters.";
  if (f.type === "radio_option" || (f.type === "check_box" && count === 1))
    return null;
  const min = f.min_values ?? 1;
  const max = f.max_values ?? (f.type === "check_box" ? count : 1);
  return min >= 1 && min <= max && max <= count
    ? null
    : `"${f.label}" needs 1 ≤ min ≤ max ≤ ${count}.`;
}

const toBody = (fields: Field[]) =>
  fields.map((f) => ({
    label: f.label.trim(),
    type: f.type,
    description: f.description?.trim() || undefined,
    length: TEXT.includes(f.type) ? (f.length ?? 100) : undefined,
    options: LIMITS[f.type] ? clean(f.options) : [],
    min_values:
      f.type === "selector" || f.type === "check_box"
        ? f.min_values
        : undefined,
    max_values:
      f.type === "selector" || f.type === "check_box"
        ? f.max_values
        : undefined,
  }));

export function FieldsEditor({
  guildId,
  path,
  initial,
  types,
  onDirty,
}: {
  guildId: string;
  path: string;
  initial: Field[];
  types: FieldType[];
  onDirty: (dirty: boolean) => void;
}) {
  const [fields, setList] = useState(() =>
    initial.map((f, key) => ({ ...f, key })),
  );
  const [editing, setEditing] = useState<{
    draft: (typeof fields)[number];
    isNew: boolean;
  } | null>(null);
  const [saved, setSaved] = useState(() => JSON.stringify(toBody(initial)));
  const dirty = JSON.stringify(toBody(fields)) !== saved;
  const setFields = (next: typeof fields) => {
    setList(next);
    if (!save.isPending) save.reset();
  };
  const save = useTicketSave(guildId);
  // An open field draft counts too, so closing the tab can't drop it silently.
  useEffect(() => onDirty(dirty || !!editing), [dirty, editing, onDirty]);
  const update = (key: number, patch: Partial<Field>) =>
    setEditing((e) =>
      e && e.draft.key === key ? { ...e, draft: { ...e.draft, ...patch } } : e,
    );
  const error =
    fields.map(problem).find(Boolean) ??
    (fields.filter((f) => f.type === "file_upload").length > 1
      ? "A form can only have one file upload field."
      : null);

  const submit = () => {
    const body = toBody(fields);
    save.mutate(
      { method: "PUT", path, body: { fields: body } },
      {
        onSuccess: () => setSaved(JSON.stringify(body)),
      },
    );
  };

  if (editing) {
    const f = editing.draft;
    // A second file upload is checked here too, before it reaches the list.
    const others = fields.filter((x) => x.key !== f.key);
    const issue =
      problem(f) ??
      (f.type === "file_upload" && others.some((x) => x.type === f.type)
        ? "A form can only have one file upload field."
        : null);
    return (
      <div className="grid gap-4">
        <Row label="Field type">
          <Pick
            value={f.type}
            onChange={(type) =>
              update(f.key, {
                type,
                options: [],
                length: undefined,
                min_values: undefined,
                max_values: undefined,
              })
            }
            options={types.map((t) => ({
              id: t.type,
              name: t.name,
              description: t.description,
            }))}
            placeholder="Field type"
          />
        </Row>
        <div className="grid gap-4 sm:grid-cols-2">
          <Row label="Question name">
            <Input
              maxLength={45}
              value={f.label}
              onChange={(e) => update(f.key, { label: e.target.value })}
            />
          </Row>
          <Row label="Description">
            <Input
              maxLength={100}
              value={f.description ?? ""}
              onChange={(e) => update(f.key, { description: e.target.value })}
            />
          </Row>
        </div>
        {TEXT.includes(f.type) && (
          <Row label="Max length">
            <Input
              type="number"
              min={1}
              max={4000}
              value={f.length ?? 100}
              onChange={(e) =>
                update(f.key, { length: Number(e.target.value) })
              }
            />
          </Row>
        )}
        {LIMITS[f.type] && (
          <Row label="Options (comma separated)">
            <Input
              value={f.options.join(",")}
              onChange={(e) =>
                update(f.key, { options: e.target.value.split(",") })
              }
            />
          </Row>
        )}
        {(f.type === "selector" || f.type === "check_box") && (
          <div className="grid grid-cols-2 gap-3">
            {(["min_values", "max_values"] as const).map((k) => (
              <Row
                key={k}
                label={k === "min_values" ? "Min selections" : "Max selections"}
              >
                <Input
                  type="number"
                  min={1}
                  value={f[k] ?? ""}
                  onChange={(e) =>
                    update(f.key, {
                      [k]: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
              </Row>
            ))}
          </div>
        )}
        {issue && f.label && (
          <p className="text-sm text-destructive">{issue}</p>
        )}
        <div className="flex justify-end gap-2 border-t border-(--color-border) pt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditing(null)}
          >
            Cancel
          </Button>
          <Button
            colorStyle="simple"
            size="sm"
            disabled={!!issue}
            onClick={() => {
              setFields(
                editing.isNew
                  ? [...fields, f]
                  : fields.map((x) => (x.key === f.key ? f : x)),
              );
              setEditing(null);
            }}
          >
            Save field
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {fields.length} of 5 fields
        </p>
        <Button
          colorStyle="simple"
          size="sm"
          disabled={fields.length >= 5 || !types.length}
          onClick={() =>
            setEditing({
              isNew: true,
              draft: {
                key: Math.max(-1, ...fields.map((f) => f.key)) + 1,
                label: "",
                type: types[0].type,
                options: [],
              },
            })
          }
        >
          <PlusIcon />
          Add field
        </Button>
      </div>
      <ol className="divide-y divide-(--color-border)">
        {fields.map((f) => (
          <li key={f.key} className="flex flex-wrap items-center gap-1 py-3">
            <div className="min-w-0 flex-1 basis-40">
              <p className="truncate font-medium">{f.label}</p>
              <p className="text-sm text-muted-foreground">
                {types.find((t) => t.type === f.type)?.name ?? f.type}
              </p>
            </div>
            <IconAction
              label="Edit field"
              onClick={() => setEditing({ draft: f, isNew: false })}
            >
              <PencilSimpleIcon />
            </IconAction>
            <IconAction
              label="Remove field"
              onClick={() => setFields(fields.filter((x) => x.key !== f.key))}
            >
              <TrashIcon />
            </IconAction>
          </li>
        ))}
      </ol>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Status save={save} />
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!dirty || save.isPending}
          onClick={() =>
            setFields(
              (JSON.parse(saved) as Field[]).map((f, key) => ({ ...f, key })),
            )
          }
        >
          Reset
        </Button>
        <Button
          colorStyle="simple"
          size="sm"
          disabled={!dirty || !!error || save.isPending}
          onClick={submit}
        >
          Save form
        </Button>
      </div>
    </div>
  );
}
