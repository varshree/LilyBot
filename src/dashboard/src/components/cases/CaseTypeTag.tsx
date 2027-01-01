import { Tag } from "@/components/data-table/cells";
import { getCaseType } from "./caseTypes";

export function CaseTypeTag({ type }: { type: string }) {
  const { label, icon: Icon, tone } = getCaseType(type);
  return (
    <Tag tone={tone} icon={<Icon className="size-3.5 shrink-0" aria-hidden />}>
      {label}
    </Tag>
  );
}
