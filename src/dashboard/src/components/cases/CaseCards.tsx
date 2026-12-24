import { Eye, MessageSquareText } from "lucide-react";
import { Link, useLocation } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Case } from "@/hooks/useCases";
import { getCaseType } from "./caseTypes";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function CaseCard({ item }: { item: Case }) {
  const { label, icon: Icon, tone } = getCaseType(item.case_type);
  const { search } = useLocation();

  return (
    <Card className="flex-row items-start gap-3 border-(--color-border) p-4 shadow-none">
      <div
        className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}
      >
        <Icon className="size-5" aria-hidden />
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">
          {label}{" "}
          <span className="font-normal text-(--color-text-secondary)">
            #{item.id}
          </span>
        </h2>
        <div className="mt-1 flex items-start gap-1.5 text-sm">
          <MessageSquareText
            className="mt-0.5 size-4 shrink-0 text-(--color-primary)"
            aria-hidden
          />
          <p className="line-clamp-2 min-w-0 break-words">
            {item.reason || "No reason was given."}
          </p>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-(--color-text-secondary)">
          {item.guild.icon_url && (
            <img
              src={item.guild.icon_url}
              alt=""
              className="size-5 rounded-full"
            />
          )}
          <span className="truncate">{item.guild.name}</span>
          {item.created_at && (
            <time dateTime={item.created_at} className="ml-auto shrink-0">
              {dateFormat.format(new Date(item.created_at))}
            </time>
          )}
        </div>
      </div>

      <Link
        to={`/dashboard/cases/${item.id}`}
        state={{ search }}
        aria-label={`View details for case ${item.id}`}
        className={buttonVariants({
          variant: "ghost",
          size: "icon",
          className: "shrink-0",
        })}
      >
        <Eye />
      </Link>
    </Card>
  );
}
