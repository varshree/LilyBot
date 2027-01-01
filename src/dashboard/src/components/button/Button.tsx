import { Button as BaseButton } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import { Link } from "react-router";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary";
export type ButtonSize = "md" | "sm";
export type ButtonShape = "rounded" | "pill";
export type ButtonColorStyle = "gradient" | "simple";

const buttonVariants = cva(
  [
    "group inline-flex cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap border",
    "font-(family-name:--font-body) font-medium no-underline",
    "[&>svg]:size-[1em] [&>svg]:opacity-60",
    "[transition:translate_.15s_ease,scale_.15s_ease,box-shadow_.2s_ease,background-color_.2s_ease,filter_.2s_ease]",
    "not-disabled:hover:-translate-y-0.5",
    "not-disabled:active:translate-y-0 not-disabled:active:scale-[0.96] not-disabled:active:[transition-duration:.06s]",
    "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--btn-primary-bg)",
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none",
    "motion-reduce:transition-none motion-reduce:not-disabled:hover:translate-y-0 motion-reduce:not-disabled:active:scale-100",
  ],
  {
    variants: {
      variant: {
        primary: "border-transparent text-(--btn-primary-text)",
        secondary:
          "border-(--color-border) bg-(--color-surface) text-(--color-text-primary) shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] not-disabled:hover:bg-(--btn-secondary-bg)",
      },
      size: {
        md: "min-h-11 px-8 text-[0.95rem] leading-none",
        sm: "min-h-9 px-5 text-sm leading-none",
      },
      colorStyle: {
        gradient: "",
        simple: "",
      },
      shape: {
        rounded: "rounded-lg",
        pill: "rounded-full",
      },
    },
    compoundVariants: [
      {
        variant: "primary",
        colorStyle: "gradient",
        class:
          "bg-origin-border bg-linear-to-b from-[color-mix(in_srgb,var(--btn-primary-bg),white_12%)] to-[color-mix(in_srgb,var(--btn-primary-bg-hover),black_10%)] shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_4px_14px_var(--btn-primary-glow)] not-disabled:hover:brightness-108 not-disabled:hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_8px_20px_var(--btn-primary-glow)]",
      },
      {
        variant: "primary",
        colorStyle: "simple",
        class:
          "bg-(--btn-primary-bg) not-disabled:hover:bg-(--btn-primary-bg-hover)",
      },
      { shape: "rounded", size: "md", class: "px-6" },
      { shape: "rounded", size: "sm", class: "px-4" },
    ],
  },
);

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  /** Primary only: "gradient" (default) or "simple" for one flat colour. */
  colorStyle?: ButtonColorStyle;
  icon?: ReactNode;
  className?: string;
  children?: ReactNode;
}

type ButtonAsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps> & {
    href?: undefined;
  };
type ButtonAsLink = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof CommonProps> & {
    href: string;
  };
export type ButtonProps = ButtonAsButton | ButtonAsLink;

const isExternal = (href: string) => /^(https?:)?\/\//.test(href);

export default function Button({
  variant = "primary",
  size = "md",
  shape = "pill",
  colorStyle = "gradient",
  icon,
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    buttonVariants({ variant, size, shape, colorStyle }),
    className,
  );
  const content = (
    <>
      {icon && (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex text-[1.15em] transition-[scale] duration-200 [&_svg]:size-[1em]",
            "group-[:hover:not(:disabled)]:scale-[1.12] motion-reduce:scale-100! motion-reduce:transition-none",
          )}
        >
          {icon}
        </span>
      )}
      {children}
    </>
  );

  if (props.href !== undefined) {
    const { href, ...rest } = props;
    return isExternal(href) ? (
      <a
        href={href}
        className={classes}
        target="_blank"
        rel="noopener noreferrer"
        {...rest}
      >
        {content}
      </a>
    ) : (
      <Link to={href} className={classes} {...rest} reloadDocument>
        {content}
      </Link>
    );
  }

  return (
    <BaseButton
      type="button"
      className={classes}
      {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {content}
    </BaseButton>
  );
}
