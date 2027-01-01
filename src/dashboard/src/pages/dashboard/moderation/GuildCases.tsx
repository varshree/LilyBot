import { useParams } from "react-router";
import { GuildCaseTable } from "@/components/cases/GuildCaseTable";
import { TablePage } from "@/components/data-table/TablePage";
import { useGuildCases } from "@/hooks/useGuildCases";
import { useListParams } from "@/hooks/useListParams";

export default function GuildCasesPage() {
  const { guildId = "" } = useParams();
  const { params, page, update } = useListParams();
  const userId = params.get("user");
  const moderatorId = params.get("moderator");
  const caseType = params.get("type");
  const { data, error, loading } = useGuildCases({
    guildId,
    page,
    caseType,
    userId,
    moderatorId,
  });

  return (
    <TablePage
      title="Cases"
      noun="case"
      count={data?.pagination.total_count}
      tableClassName="min-w-5xl"
      loading={loading}
      error={error && <p>Cases couldn&apos;t be loaded.</p>}
      empty={
        data?.cases.length === 0 &&
        (userId || moderatorId || caseType
          ? "No cases match these filters."
          : "This server has no cases.")
      }
      pagination={data?.pagination}
      onPage={(p) => update({ page: String(p) })}
    >
      <GuildCaseTable
        items={data?.cases ?? []}
        userId={userId}
        moderatorId={moderatorId}
        caseType={caseType}
        onChange={update}
      />
    </TablePage>
  );
}
