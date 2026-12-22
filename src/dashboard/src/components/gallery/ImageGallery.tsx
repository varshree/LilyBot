import { useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./ImageGallery.module.css";

export interface MangaGalleryImage {
  image: string;
  label: string;
}

export interface MangaGalleryProps {
  images: MangaGalleryImage[];
  title?: string;
  className?: string;
}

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
      className={[styles.gallery, className].filter(Boolean).join(" ")}
      aria-roledescription="carousel"
      aria-label={title ?? "Image gallery"}
      onKeyDown={handleKeyDown}
    >
      {title && <h2 className={styles.title}>{title}</h2>}

      <figure className={styles.stage} aria-live="polite">
        <img
          key={index}
          src={current.image}
          alt={current.label}
          className={styles.picture}
        />
      </figure>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.button}
          onClick={() => go(index - 1)}
          disabled={single}
          aria-label="Previous image"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>

        <p className={styles.caption}>
          {current.label}
          <span className={styles.count}>
            {index + 1} of {total}
          </span>
        </p>

        <button
          type="button"
          className={styles.button}
          onClick={() => go(index + 1)}
          disabled={single}
          aria-label="Next image"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
