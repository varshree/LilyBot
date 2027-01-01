import { useParams } from "react-router";
import { TablePage } from "@/components/data-table/TablePage";
import { RankHistoryTable } from "@/components/rank_history/RankHistoryTable";
import { useListParams } from "@/hooks/useListParams";
import { useRankHistory } from "@/hooks/useRankHistory";
import type { HistoryFilters } from "@/hooks/types";
import { HttpError } from "@/lib/api";

export default function RankHistory() {
  const { guildId } = useParams();
  const { params, page, update } = useListParams();
  const filters: HistoryFilters = {
    staff_id: params.get("staff_id"),
    updated_by: params.get("updated_by"),
    update_type: params.get("update_type"),
    old_role_id: params.get("old_role_id"),
    new_role_id: params.get("new_role_id"),
  };
  const { data, error, isPending } = useRankHistory(guildId, page, filters);

  return (
    <TablePage
      title="Rank history"
      noun="update"
      count={data?.total_count}
      tableClassName="min-w-[74rem]"
      loading={isPending}
      error={
        error &&
        !data && (
          <p>
            {error instanceof HttpError && error.status === 403
              ? "You don’t have permission to view rank history."
              : "Rank history couldn’t be loaded. Refresh the page to try again."}
          </p>
        )
      }
      empty={
        data?.items.length === 0 &&
        (Object.values(filters).some(Boolean)
          ? "No updates match these filters."
          : "No rank updates yet.")
      }
      pagination={data}
      onPage={(p) => update({ page: String(p) })}
    >
      <RankHistoryTable
        items={data?.items ?? []}
        guildId={guildId}
        filters={filters}
        onChange={update}
      />
    </TablePage>
  );
}
