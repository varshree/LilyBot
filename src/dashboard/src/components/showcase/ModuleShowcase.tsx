import type { CSSProperties } from "react";
import { ArrowRightIcon } from "@phosphor-icons/react";
import Button from "../button/Button";
import { HEADING, MODULES, SUBHEADING } from "../../configs/modules.data";

export default function ModuleShowcase() {
  return (
    <section
      className="mx-auto flex max-w-[1104px] flex-col items-center text-center"
      aria-labelledby="toolkit-title"
    >
      <h2
        id="toolkit-title"
        className="font-(family-name:--font-hand) font-normal text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.1]"
      >
        {HEADING}
      </h2>
      <p className="mt-3 text-[1.125rem] text-(--color-text-secondary)">
        {SUBHEADING}
      </p>

      <ul className="my-10 grid w-full grid-cols-4 gap-4 text-left max-[961px]:grid-cols-2 max-[521px]:grid-cols-1">
        {MODULES.map(({ name, icon: Icon, color, description }) => (
          <li
            key={name}
            className="rounded-3xl border border-[color-mix(in_srgb,var(--color-text-primary)_10%,transparent)] bg-(--color-surface) p-[1.4rem]"
            style={{ "--tone": color } as CSSProperties}
          >
            <span className="mb-5 grid size-12 place-items-center rounded-[14px] bg-[color-mix(in_srgb,var(--tone)_14%,var(--color-surface))] text-(--tone) [@media(prefers-color-scheme:dark)]:bg-[color-mix(in_srgb,var(--tone)_24%,var(--color-surface))] [@media(prefers-color-scheme:dark)]:text-[color-mix(in_srgb,var(--tone)_50%,white)]">
              <Icon size={22} aria-hidden="true" />
            </span>
            <h3 className="mb-[0.35rem] font-(family-name:--font-hand) font-normal text-[1.6rem]">
              {name}
            </h3>
            <p className="text-[0.95rem] leading-[1.55] text-(--color-text-secondary)">
              {description}
            </p>
          </li>
        ))}
      </ul>

      <Button variant="secondary" href="/commands">
        See all commands <ArrowRightIcon size={18} aria-hidden="true" />
      </Button>
    </section>
  );
}
