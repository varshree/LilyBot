import { ShapesIcon } from "@phosphor-icons/react";
import { DataTable } from "@/components/data-table/DataTable";
import {
  DateCell,
  ReasonCell,
  ServerCell,
  ViewLink,
} from "@/components/data-table/cells";
import {
  SelectFilter,
  ServerFilter,
  type Server,
} from "@/components/data-table/filters";
import type { Case } from "@/hooks/types";
import { CASE_TYPES } from "./caseTypes";
import { CaseTypeTag } from "./CaseTypeTag";

type Props = {
  items: Case[];
  servers: Server[];
  guildId: string | null;
  caseType: string | null;
  onChange: (changes: Record<string, string | null>) => void;
};

export function CaseTable({
  items,
  servers,
  guildId,
  caseType,
  onChange,
}: Props) {
  return (
    <DataTable
      items={items}
      rowKey={(c) => String(c.id)}
      columns={[
        {
          key: "server",
          width: "14rem",
          header: (
            <ServerFilter
              servers={servers}
              value={guildId}
              onChange={(guild) => onChange({ guild })}
            />
          ),
          cell: (c) => <ServerCell guild={c.guild} id={String(c.id)} />,
        },
        {
          key: "type",
          width: "11rem",
          header: (
            <SelectFilter
              label="Type"
              all="All types"
              allIcon={<ShapesIcon className="size-4 shrink-0" aria-hidden />}
              value={caseType}
              onChange={(type) => onChange({ type })}
              options={Object.entries(CASE_TYPES).map(
                ([value, { label, icon: Icon }]) => ({
                  value,
                  label,
                  icon: <Icon className="size-4 shrink-0" aria-hidden />,
                }),
              )}
            />
          ),
          cell: (c) => <CaseTypeTag type={c.case_type} />,
        },
        {
          key: "reason",
          width: "minmax(0,1fr)",
          header: "Reason",
          cell: (c) => <ReasonCell reason={c.reason} />,
        },
        {
          key: "date",
          width: "8rem",
          header: "Date",
          cell: (c) => <DateCell value={c.created_at} />,
        },
        {
          key: "view",
          width: "2.25rem",
          cell: (c) => (
            <ViewLink
              to={`/dashboard/cases/${c.id}`}
              label={`View details for case ${c.id}`}
            />
          ),
        },
      ]}
    />
  );
}
