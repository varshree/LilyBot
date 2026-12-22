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

const buttonVariants = cva(
  [
    "group inline-flex cursor-pointer items-center justify-center gap-[0.65rem] whitespace-nowrap rounded-full border border-transparent",
    "font-(family-name:--font-hand) font-normal no-underline",
    "[transition:translate_.15s_ease,scale_.15s_ease,box-shadow_.2s_ease,background-color_.2s_ease]",
    "not-disabled:hover:-translate-y-0.5",
    "not-disabled:active:translate-y-0 not-disabled:active:scale-[0.96] not-disabled:active:[transition-duration:.06s]",
    "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--btn-primary-bg)",
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none",
    "motion-reduce:transition-none motion-reduce:not-disabled:hover:translate-y-0 motion-reduce:not-disabled:active:scale-100",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-(--btn-primary-bg) text-(--btn-primary-text) shadow-[0_4px_14px_var(--btn-primary-glow)] not-disabled:hover:bg-(--btn-primary-bg-hover) not-disabled:hover:shadow-[0_8px_20px_var(--btn-primary-glow)]",
        secondary:
          "border-(--btn-secondary-border) bg-(--btn-secondary-bg) text-(--btn-secondary-text) not-disabled:hover:bg-(--btn-secondary-bg-hover)",
      },
      size: {
        md: "min-h-13 px-[1.6rem] text-[1.25rem] leading-none",
        sm: "min-h-10 px-[1.15rem] text-[0.95rem] leading-none",
      },
    },
  },
);

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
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
  icon,
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  const content = (
    <>
      {icon && (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex transition-[scale] duration-200 [&_svg]:size-[1em]",
            "group-[:hover:not(:disabled)]:scale-[1.12] motion-reduce:scale-100! motion-reduce:transition-none",
            size === "sm" ? "text-[1.1rem]" : "text-[1.3rem]",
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
