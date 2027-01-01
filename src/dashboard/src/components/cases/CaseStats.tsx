import { GavelIcon } from "@phosphor-icons/react";
import { StatsDialog } from "@/components/data-table/StatsDialog";
import { useCaseStats } from "@/hooks/useCaseStats";
import { CASE_TYPES } from "./caseTypes";

export function CaseStats() {
  const { data, error } = useCaseStats();

  return (
    <StatsDialog
      title="Case stats"
      error={error}
      stats={[
        {
          key: "all",
          label: "All cases",
          value: data?.total ?? "–",
          icon: <GavelIcon className="size-5" aria-hidden />,
        },
        ...Object.entries(CASE_TYPES).map(
          ([key, { label, icon: Icon, tone }]) => ({
            key,
            label,
            tone,
            value: data ? (data.by_type[key] ?? 0) : "–",
            icon: <Icon className="size-5" aria-hidden />,
          }),
        ),
      ]}
    />
  );
}
