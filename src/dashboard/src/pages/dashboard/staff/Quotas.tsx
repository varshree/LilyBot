import { useState } from "react";
import { useParams } from "react-router";
import { PlusIcon } from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import { Skeleton } from "@/components/ui/skeleton";
import QuotaCard from "@/components/quota/QuotaCard";
import QuotaFormModal from "@/components/quota/QuotaFormModal";
import { useQuotas } from "@/hooks/useQuotas";

const GRID = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

export default function Quotas() {
  const { guildId = "" } = useParams();
  const { data, isPending } = useQuotas(guildId);
  const [creating, setCreating] = useState(false);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Staff Quotas</h1>
          <p className="text-sm text-muted-foreground">
            Manage staff quotas and track their assigned responsibilities.
          </p>
        </div>

        <Button size="sm" icon={<PlusIcon />} onClick={() => setCreating(true)}>
          New quota
        </Button>
      </header>

      {isPending ? (
        <div className={GRID}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-72 rounded-3xl" />
          ))}
        </div>
      ) : !data ? (
        <p role="alert">Couldn’t load quotas. Refresh the page to try again.</p>
      ) : data.length ? (
        <div className={GRID}>
          {data.map((quota) => (
            <QuotaCard key={quota.id} guildId={guildId} quota={quota} />
          ))}
        </div>
      ) : (
        <p className="text-(--color-text-secondary)">No quotas yet.</p>
      )}

      {creating && (
        <QuotaFormModal guildId={guildId} onClose={() => setCreating(false)} />
      )}
    </div>
  );
}
