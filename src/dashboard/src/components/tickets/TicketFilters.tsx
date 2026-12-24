import { Server, Shapes, Ticket } from "lucide-react";
import type { ReactNode } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Props = {
  servers: { id: string; name: string; icon_url: string | null }[];
  guildId: string | null;
  ticketType: string | null;
  ticketTypes: string[];
  onChange: (key: "guild" | "type", value: string | null) => void;
};

type Option = { value: string; label: string; icon: ReactNode };

export function TicketFilters({
  servers,
  guildId,
  ticketType,
  ticketTypes,
  onChange,
}: Props) {
  const serverIcon = <Server className="size-4" aria-hidden />;

  const filters: {
    key: "guild" | "type";
    name: string;
    value: string | null;
    options: Option[];
  }[] = [
    {
      key: "guild",
      name: "Server",
      value: guildId,
      options: [
        { value: "all", label: "All servers", icon: serverIcon },
        ...servers.map((s) => ({
          value: s.id,
          label: s.name,
          icon: s.icon_url ? (
            <img src={s.icon_url} alt="" className="size-4 rounded-full" />
          ) : (
            serverIcon
          ),
        })),
      ],
    },
    {
      key: "type",
      name: "Ticket type",
      value: ticketType,
      options: [
        {
          value: "all",
          label: "All types",
          icon: <Shapes className="size-4" aria-hidden />,
        },
        ...ticketTypes.map((type) => ({
          value: type,
          label: type,
          icon: <Ticket className="size-4" aria-hidden />,
        })),
      ],
    },
  ];

  return (
    <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-[14rem_14rem]">
      {filters.map((f) => {
        const selected = f.options.find((o) => o.value === (f.value ?? "all"));

        return (
          <Select
            key={f.key}
            value={f.value ?? "all"}
            items={f.options.map(({ value, label }) => ({ value, label }))}
            onValueChange={(v) => onChange(f.key, v === "all" ? null : v)}
          >
            <SelectTrigger
              aria-label={f.name}
              className="w-full border-(--color-border)"
            >
              <span className="shrink-0 text-(--color-primary)">
                {selected?.icon ?? f.options[0].icon}
              </span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {f.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.icon}
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      })}
    </div>
  );
}
