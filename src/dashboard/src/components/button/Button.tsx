import { Link } from "react-router";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
import styles from "./Buttons.module.css";

export type ButtonVariant = "primary" | "secondary";
export type ButtonSize = "md" | "sm";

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

export default function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", icon, className, children } = props;

  const classes = [
    styles.button,
    styles[variant],
    size === "sm" && styles.sm,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </>
  );

  if (props.href !== undefined) {
    const {
      href,
      variant: _v,
      size: _s,
      icon: _i,
      className: _c,
      children: _ch,
      ...rest
    } = props;

    if (isExternal(href)) {
      return (
        <a
          href={href}
          className={classes}
          target="_blank"
          rel="noopener noreferrer"
          {...rest}
        >
          {content}
        </a>
      );
    }

    return (
      <Link to={href} className={classes} {...rest} reloadDocument>
        {content}
      </Link>
    );
  }

  const {
    variant: _v,
    size: _s,
    icon: _i,
    className: _c,
    children: _ch,
    type = "button",
    ...rest
  } = props;

  return (
    <button type={type} className={classes} {...rest}>
      {content}
    </button>
  );
}
