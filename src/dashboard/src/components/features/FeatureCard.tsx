import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import type { FeatureCardProps } from "./FeatureCard.types";
import styles from "./FeatureCard.module.css";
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

  const classes = [
    styles.feature,
    reverse ? styles.featureReverse : "",
    hasImages ? "" : styles.featureTextOnly,
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={classes}>
      <div className={styles.text}>
        {tag && (
          <span className={styles.tag}>
            {icon}
            {tag}
          </span>
        )}

        <h2 className={styles.title}>{title}</h2>

        <div className={styles.highlight}>
          {paragraphs.map((paragraph, index) => (
            <p key={index} className={styles.description}>
              {paragraph}
            </p>
          ))}
        </div>

        {documentationHref && (
          <Link to={documentationHref} className={styles.more}>
            {documentationLabel}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
      </div>

      {hasImages && images && (
        <div className={styles.showcase}>
          <MangaGallery images={images} />
        </div>
      )}
    </section>
  );
}
