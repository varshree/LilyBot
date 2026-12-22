import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { Menu, X } from "lucide-react";
import { FaDiscord } from "react-icons/fa6";
import Button from "../button/Button";
import styles from "./Navbar.module.css";

const INVITE_URL =
  "https://discord.com/oauth2/authorize?client_id=1516297235384762489&permissions=2279554899373264&integration_type=0&scope=bot";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/commands", label: "Commands" },
  { href: "/modules", label: "Modules" },
  { href: "/policies", label: "Policies" },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();

  const closeMenu = () => setIsOpen(false);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const invite = (
    <Button size="sm" href={INVITE_URL} icon={<FaDiscord />}>
      Invite Bot
    </Button>
  );

  return (
    <nav className={styles.navbar} aria-label="Main">
      <div className={styles.container}>
        <Link to="/" className={styles.brand} onClick={closeMenu}>
          <img
            src="/assets/Kaede.webp"
            alt="Lily"
            width={44}
            height={44}
            className={styles.avatar}
          />
        </Link>

        <div
          id="primary-navigation"
          className={`${styles.links} ${isOpen ? styles.open : ""}`}
        >
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              to={href}
              className={`${styles.link} ${isActive(href) ? styles.linkActive : ""}`}
              aria-current={isActive(href) ? "page" : undefined}
              onClick={closeMenu}
            >
              {label}
            </Link>
          ))}

          <div className={styles.inviteMobile}>{invite}</div>
        </div>

        <div className={styles.invite}>{invite}</div>

        <button
          type="button"
          className={styles.menuButton}
          onClick={() => setIsOpen((open) => !open)}
          aria-label="Toggle navigation"
          aria-expanded={isOpen}
          aria-controls="primary-navigation"
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </nav>
  );
}
