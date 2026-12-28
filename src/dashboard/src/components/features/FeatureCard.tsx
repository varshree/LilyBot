import { Link } from "react-router";
import { ArrowRightIcon } from "@phosphor-icons/react";
import type { FeatureCardProps } from "./FeatureCard.types";
import { cn } from "@/lib/utils";
import MangaGallery from "../gallery/ImageGallery";

export function FeatureCard({
  title,
  description,
  tag,
  icon,
  documentationHref,
  documentationLabel = "Learn more",
  images,
  reverse = false,
  className,
}: FeatureCardProps) {
  const paragraphs = Array.isArray(description) ? description : [description];
  const hasImages = Boolean(images && images.length > 0);

  const classes = cn(
    "grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-[clamp(2rem,5vw,4.5rem)] py-[clamp(2rem,4vw,3.5rem)]",
    reverse && "grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]",
    !hasImages && "grid-cols-[minmax(0,1fr)]",
    "max-[861px]:grid-cols-[minmax(0,1fr)]",
    className,
  );

  return (
    <section className={classes}>
      <div
        className={cn(
          "flex min-w-0 max-w-[46ch] flex-col items-start gap-[1.1rem] max-[861px]:order-0 max-[861px]:max-w-none",
          reverse && "order-2",
        )}
      >
        {tag && (
          <span className="inline-flex items-center gap-2 rounded-full bg-(--color-accent-light) px-[0.95rem] py-[0.3rem] font-(family-name:--font-hand) font-normal text-[1.1rem] text-(--color-primary)">
            {icon}
            {tag}
          </span>
        )}

        <h2 className="max-w-[18ch] text-balance font-(family-name:--font-hand) font-normal text-[clamp(2.25rem,3.6vw,3rem)] leading-[1.1] text-(--color-text-primary)">
          {title}
        </h2>

        <div className="flex flex-col gap-[0.6rem] rounded-[4px_20px_20px_20px] bg-(--color-accent-light) px-[1.35rem] py-[1.1rem]">
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className="text-[1.05rem] leading-[1.65] text-(--color-text-primary)"
            >
              {paragraph}
            </p>
          ))}
        </div>

        {documentationHref && (
          <Link
            to={documentationHref}
            className="ml-2 inline-flex items-center gap-2 font-(family-name:--font-hand) font-normal text-[1.25rem] text-(--color-text-primary) no-underline hover:text-(--color-primary) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-primary)"
          >
            {documentationLabel}
            <ArrowRightIcon size={18} aria-hidden="true" />
          </Link>
        )}
      </div>

      {hasImages && images && (
        <div
          className={cn(
            "min-w-0 rounded-[28px] border border-(--color-border) bg-(--color-surface) p-[1.1rem] shadow-[0_16px_40px_rgb(0_0_0/0.08)] max-[861px]:-order-1 [&_figure]:border-0 [&_figure]:bg-(--color-bg)",
            reverse && "order-1",
          )}
        >
          <MangaGallery images={images} />
        </div>
      )}
    </section>
  );
}
