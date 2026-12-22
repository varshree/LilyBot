import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { FaDiscord } from "react-icons/fa6";
import Button from "../button/Button";
import ProfileMenu from "./ProfileMenu";
import { LOGIN_URL, useAuth } from "../../hooks/useAuth";
import styles from "./Navbar.module.css";

import { NAV_LINKS } from "../../configs/navbar";

const DASHBOARD_PATH = "/dashboard";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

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

  const authButton =
    user === undefined ? null : user ? (
      <Button
        size="sm"
        href={DASHBOARD_PATH}
        icon={<LayoutDashboard size={16} />}
      >
        Dashboard
      </Button>
    ) : (
      <Button size="sm" href={LOGIN_URL} icon={<FaDiscord />}>
        Login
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
          {NAV_LINKS.map(({ href, label }) => (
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

          <div className={styles.mobileAuth} onClick={closeMenu}>
            {authButton}
          </div>
        </div>

        <div className={styles.actions}>
          <div className={styles.desktopAuth}>{authButton}</div>

          {user && (
            <ProfileMenu user={user} onOpen={closeMenu} onLogout={logout} />
          )}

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
      </div>
    </nav>
  );
}
