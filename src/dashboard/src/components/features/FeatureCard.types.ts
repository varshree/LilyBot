import type { ReactNode } from "react";

export interface FeatureBadge {
  icon: ReactNode;
  position: "top-right" | "left" | "right" | "bottom-right";
}

export interface FeatureCardImage {
  image: string;
  label: string;
}

export interface FeatureCardProps {
  title: string;
  tag?: string;
  icon?: ReactNode;
  description: string | string[];
  documentationHref?: string;
  documentationLabel?: string;
  images?: FeatureCardImage[];
  badges?: FeatureBadge[];
  reverse?: boolean;
  className?: string;
}
