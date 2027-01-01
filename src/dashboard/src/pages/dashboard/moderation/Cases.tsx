import Button from "@/components/button/Button";
import { CaseStats } from "@/components/cases/CaseStats";
import { CaseTable } from "@/components/cases/CaseTable";
import { TablePage } from "@/components/data-table/TablePage";
import { useCases } from "@/hooks/useCases";
import { useListParams } from "@/hooks/useListParams";
import { useOverview } from "@/hooks/useOverview";

export default function CasesPage() {
  const { params, page, update } = useListParams();
  const guildId = params.get("guild");
  const caseType = params.get("type");
  const { data, error, loading, retry } = useCases({ page, guildId, caseType });
  const { data: overview } = useOverview();

  return (
    <TablePage
      title="Your cases"
      noun="case"
      count={data?.pagination.total_count}
      stats={<CaseStats />}
      tableClassName="min-w-3xl"
      loading={loading}
      error={
        error && (
          <>
            <p>Your cases couldn&apos;t be loaded.</p>
            <Button variant="secondary" size="sm" onClick={retry}>
              Try again
            </Button>
          </>
        )
      }
      empty={
        data?.cases.length === 0 &&
        (guildId || caseType
          ? "No cases match these filters."
          : "You have no cases.")
      }
      pagination={data?.pagination}
      onPage={(p) => update({ page: String(p) })}
    >
      <CaseTable
        items={data?.cases ?? []}
        servers={overview?.servers ?? []}
        guildId={guildId}
        caseType={caseType}
        onChange={update}
      />
    </TablePage>
  );
}
