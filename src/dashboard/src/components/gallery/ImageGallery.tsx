import { useState, type KeyboardEvent } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

export interface MangaGalleryImage {
  image: string;
  label: string;
}

export interface MangaGalleryProps {
  images: MangaGalleryImage[];
  title?: string;
  className?: string;
}

const NAV_BUTTON =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-[color-mix(in_srgb,var(--color-text-primary)_10%,transparent)] bg-(--color-surface) text-(--color-text-primary) transition-colors duration-200 not-disabled:hover:bg-[color-mix(in_srgb,var(--color-primary)_12%,var(--color-surface))] not-disabled:hover:text-(--color-primary) not-disabled:active:bg-[color-mix(in_srgb,var(--color-primary)_22%,var(--color-surface))] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)";

export default function MangaGallery({
  images,
  title,
  className,
}: MangaGalleryProps) {
  const [active, setActive] = useState(0);
  const total = images.length;

  if (total === 0) return null;

  const index = Math.min(active, total - 1);
  const current = images[index];
  const single = total === 1;

  const go = (next: number) => setActive((next + total) % total);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const targets: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: total - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    go(targets[event.key]);
  };

  return (
    <section
      className={cn(
        "mx-auto flex w-full max-w-[960px] flex-col gap-4",
        className,
      )}
      aria-roledescription="carousel"
      aria-label={title ?? "Image gallery"}
      onKeyDown={handleKeyDown}
    >
      {title && (
        <h2 className="text-[clamp(1.4rem,3vw,1.9rem)] font-semibold tracking-[-0.01em] text-(--color-text-primary)">
          {title}
        </h2>
      )}

      <figure
        className="aspect-4/3 overflow-hidden rounded-[20px] border border-[color-mix(in_srgb,var(--color-text-primary)_10%,transparent)] bg-(--color-surface) p-4 max-[601px]:rounded-2xl max-[601px]:p-[0.6rem]"
        aria-live="polite"
      >
        <img
          key={index}
          src={current.image}
          alt={current.label}
          className="animate-in fade-in block h-full w-full object-contain duration-250 motion-reduce:animate-none"
        />
      </figure>

      <div className="flex items-center gap-4">
        <BaseButton
          className={NAV_BUTTON}
          onClick={() => go(index - 1)}
          disabled={single}
          aria-label="Previous image"
        >
          <CaretLeftIcon size={20} aria-hidden="true" />
        </BaseButton>

        <p className="min-w-0 flex-1 text-center font-medium text-(--color-text-primary)">
          {current.label}
          <span className="mt-[0.15rem] block text-[0.8rem] font-normal text-(--color-text-secondary)">
            {index + 1} of {total}
          </span>
        </p>

        <BaseButton
          className={NAV_BUTTON}
          onClick={() => go(index + 1)}
          disabled={single}
          aria-label="Next image"
        >
          <CaretRightIcon size={20} aria-hidden="true" />
        </BaseButton>
      </div>
    </section>
  );
}
