import { FlowArrowIcon } from "@phosphor-icons/react";

export function SectionWorkflow() {
  return (
    <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-(--color-border) px-4 py-16 text-center">
      <FlowArrowIcon className="size-8 text-(--color-text-secondary)" />
      <p className="font-medium">Workflow is a work in progress</p>
      <p className="text-sm text-muted-foreground">
        You can’t set up workflows for this section yet.
      </p>
    </div>
  );
}
