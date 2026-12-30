import { useState } from "react";
import {
  CaretLeftIcon,
  CaretRightIcon,
  ClockCountdownIcon,
  GavelIcon,
  WarningCircleIcon,
  type Icon,
} from "@phosphor-icons/react";
import Button from "../button/Button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useStaffInfractions } from "@/hooks/useStaffOverview";
import { HttpError } from "@/lib/api";

const MUTED = "text-(--color-text-secondary)";
const EXPIRED = "bg-(--color-accent-light) text-(--color-text-primary)";
const ACTIVE = "bg-red-500/15 text-red-500";

function formatDate(value: string | null) {
  if (!value) return null;
  if (!/^\d{4}-/.test(value)) return value;
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Stat({
  icon: StatIcon,
  label,
  value,
  tone,
}: {
  icon: Icon;
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="flex items-center gap-2 text-2xl font-bold tabular-nums">
        <StatIcon weight="fill" className={`size-6 ${tone}`} />
        {value}
      </span>
      <span className={`text-xs ${MUTED}`}>{label}</span>
    </div>
  );
}

export default function StaffInfractions({
  guildId,
  userId,
}: {
  guildId: string;
  userId: string;
}) {
  const [page, setPage] = useState(1);
  const { data, error, isPending, isPlaceholderData } = useStaffInfractions(
    guildId,
    userId,
    page,
  );

  if (isPending) return <Skeleton className="h-40 rounded-xl" />;
  if (!data)
    return (
      <p role="alert" className="text-center">
        {error instanceof HttpError && error.status === 403
          ? "You don’t have permission to view these infractions."
          : "Couldn’t load the infractions."}
      </p>
    );

  const { summary, items, can_view_issuer: showIssuer } = data;

  if (data.total_count === 0)
    return <p className={`text-center text-sm ${MUTED}`}>No infractions.</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Stat
          icon={GavelIcon}
          label="Total"
          value={data.total_count}
          tone="text-(--color-primary)"
        />
        {summary && (
          <>
            <Stat
              icon={WarningCircleIcon}
              label="Active"
              value={summary.active}
              tone="text-red-500"
            />
            <Stat
              icon={ClockCountdownIcon}
              label="Expired"
              value={summary.expired}
              tone={MUTED}
            />
          </>
        )}
      </div>

      {summary && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(summary.by_type).map(([type, count]) => (
            <Badge key={type} className={`rounded-full capitalize ${EXPIRED}`}>
              {type.replace(/_/g, " ")}: {count}
            </Badge>
          ))}
        </div>
      )}

      <div
        className={`overflow-x-auto rounded-xl border border-border ${
          isPlaceholderData ? "opacity-60" : ""
        }`}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Issued</TableHead>
              <TableHead>Expires</TableHead>
              {showIssuer && <TableHead>Issued by</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="capitalize">
                  {s.type.replace(/_/g, " ")}
                </TableCell>
                <TableCell className="min-w-44 break-words whitespace-normal">
                  {s.reason || "No reason given"}
                </TableCell>
                <TableCell>
                  <Badge
                    className={`rounded-full ${s.is_expired ? EXPIRED : ACTIVE}`}
                  >
                    {s.is_expired ? "Expired" : "Active"}
                  </Badge>
                </TableCell>
                <TableCell>{formatDate(s.date) ?? "Unknown"}</TableCell>
                <TableCell>{formatDate(s.expiry_date) ?? "Never"}</TableCell>
                {showIssuer && (
                  <TableCell>
                    {s.issued_by ? (
                      <span className="flex items-center gap-2">
                        <Avatar className="size-6">
                          <AvatarImage
                            src={s.issued_by.avatar_url ?? undefined}
                            alt=""
                          />
                          <AvatarFallback className="text-xs">
                            {[...(s.issued_by.username ?? "?")][0]}
                          </AvatarFallback>
                        </Avatar>
                        {s.issued_by.username
                          ? `@${s.issued_by.username}`
                          : s.issued_by.id}
                      </span>
                    ) : (
                      "Unknown"
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {data.max_page > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="secondary"
            size="sm"
            icon={<CaretLeftIcon />}
            disabled={!data.has_prev || isPlaceholderData}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className={`text-sm ${MUTED}`}>
            Page {data.page} of {data.max_page}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={!data.has_next || isPlaceholderData}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
            <CaretRightIcon />
          </Button>
        </div>
      )}
    </div>
  );
}
