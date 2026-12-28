import { useState } from "react";
import Button from "@/components/button/Button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGuildRoles } from "@/hooks/useGuildRoles";
import { useQuotaMutations } from "@/hooks/useQuotas";
import {
  PERIODS,
  type Quota,
  type QuotaChanges,
  type QuotaPeriod,
} from "@/hooks/types";

export const MODAL = "rounded-2xl border border-border bg-card";
export const MODAL_TITLE = "font-(family-name:--font-hand) text-xl";

function Picker({
  value,
  items,
  placeholder,
  onChange,
}: {
  value: string | null;
  items: { value: string; label: string }[];
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select
      value={value}
      items={items}
      onValueChange={(v) => onChange(v as string)}
    >
      <SelectTrigger aria-label={placeholder} className="w-full border-border">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((i) => (
          <SelectItem key={i.value} value={i.value}>
            {i.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function QuotaFormModal({
  guildId,
  quota,
  onClose,
}: {
  guildId: string;
  quota?: Quota;
  onClose: () => void;
}) {
  const { create, update } = useQuotaMutations(guildId);
  const { data: roles } = useGuildRoles(guildId, !quota);
  const [roleId, setRoleId] = useState<string | null>(null);
  const [minMsg, setMinMsg] = useState(String(quota?.min_msg ?? 0));
  const [minMs, setMinMs] = useState(String(quota?.min_ms ?? 0));
  const [period, setPeriod] = useState<string>(quota?.check_by ?? "none");
  const [passed, setPassed] = useState(quota?.on_quota_passed ?? "");
  const [failed, setFailed] = useState(quota?.on_quota_failed ?? "");

  const saving = create.isPending || update.isPending;
  const isCount = (v: string) => /^\d+$/.test(v);
  const valid = isCount(minMsg) && isCount(minMs) && (!!quota || !!roleId);

  const submit = () => {
    const changes: QuotaChanges = {
      min_msg: Number(minMsg),
      min_ms: Number(minMs),
      check_by: period === "none" ? null : (period as QuotaPeriod),
    };
    const done = { onSuccess: onClose };
    if (quota)
      update.mutate(
        {
          id: quota.id,
          changes: {
            ...changes,
            on_quota_passed: passed.trim() || null,
            on_quota_failed: failed.trim() || null,
          },
        },
        done,
      );
    else create.mutate({ ...changes, role_id: roleId! }, done);
  };

  const field = (
    label: string,
    value: string,
    set: (v: string) => void,
    numeric = false,
  ) => (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      <Input
        type={numeric ? "number" : "text"}
        min={numeric ? 0 : undefined}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={`${MODAL} max-h-[85svh] overflow-y-auto`}>
        <DialogHeader>
          <DialogTitle className={MODAL_TITLE}>
            {quota ? `Edit ${quota.role.name} quota` : "New quota"}
          </DialogTitle>
        </DialogHeader>

        {!quota && (
          <Picker
            value={roleId}
            placeholder="Choose a role"
            items={(roles ?? []).map((r) => ({ value: r.id, label: r.name }))}
            onChange={setRoleId}
          />
        )}
        {field("Minimum messages", minMsg, setMinMsg, true)}
        {field("Minimum MS", minMs, setMinMs, true)}
        <Picker
          value={period}
          placeholder="Check period"
          items={[
            { value: "none", label: "No schedule" },
            ...Object.entries(PERIODS).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
          onChange={setPeriod}
        />
        {quota && field("On quota passed", passed, setPassed)}
        {quota && field("On quota failed", failed, setFailed)}

        {(create.isError || update.isError) && (
          <p role="alert" className="text-sm text-destructive">
            Couldn’t save the quota.
          </p>
        )}
        <DialogFooter>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" disabled={!valid || saving} onClick={submit}>
            {saving ? "Saving…" : quota ? "Save changes" : "Create quota"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
