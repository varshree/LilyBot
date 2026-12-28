import { EyeIcon } from "@phosphor-icons/react";
import { Link, useLocation } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import type { Case } from "@/hooks/types";
import { CASE_COLUMNS } from "./CaseFilters";
import { getCaseType } from "./caseTypes";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function CaseCard({ item }: { item: Case }) {
  const { label, icon: Icon, tone } = getCaseType(item.case_type);
  const { search } = useLocation();

  return (
    <div
      className={`${CASE_COLUMNS} py-2.5 transition-colors hover:bg-(--color-accent-light)/40`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {item.guild.icon_url ? (
          <img
            src={item.guild.icon_url}
            alt=""
            className="size-9 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--color-accent-light) font-semibold text-(--color-primary)"
          >
            {item.guild.name.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="min-w-0 leading-tight">
          <p className="truncate font-medium">{item.guild.name}</p>
          <h2 className="truncate text-xs text-(--color-text-secondary)">
            #{item.id}
          </h2>
        </div>
      </div>

      <span
        className={`inline-flex items-center gap-1.5 justify-self-start rounded-md px-2 py-1 text-xs font-medium ${tone}`}
      >
        <Icon className="size-3.5 shrink-0" aria-hidden />
        {label}
      </span>

      <p className="col-start-3 min-w-0 truncate">
        {item.reason || "No reason was given."}
      </p>

      {item.created_at && (
        <time
          dateTime={item.created_at}
          className="col-start-4 text-(--color-text-secondary)"
        >
          {dateFormat.format(new Date(item.created_at))}
        </time>
      )}

      <Link
        to={`/dashboard/cases/${item.id}`}
        state={{ search }}
        aria-label={`View details for case ${item.id}`}
        className={buttonVariants({
          variant: "ghost",
          size: "icon",
          className: "col-start-5",
        })}
      >
        <EyeIcon />
      </Link>
    </div>
  );
}
