import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { FaDiscord } from "react-icons/fa6";
import Button from "../button/Button";
import ProfileMenu from "./ProfileMenu";
import { LOGIN_URL, useAuth } from "../../hooks/useAuth";
import { cn } from "@/lib/utils";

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
    <nav className="sticky top-0 z-[1000] w-full px-4 py-3" aria-label="Main">
      <div className="relative mx-auto grid h-16 max-w-[880px] grid-cols-[1fr_auto_1fr] items-center rounded-[20px] border border-[color-mix(in_srgb,var(--color-text-primary)_10%,transparent)] bg-(--color-surface) pr-3.5 pl-5 shadow-[0_8px_28px_rgb(0_0_0/0.16)] max-[761px]:flex max-[761px]:h-[58px] max-[761px]:justify-between max-[761px]:rounded-2xl">
        <Link
          to="/"
          className="flex justify-self-start rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)"
          onClick={closeMenu}
        >
          <img
            src="/assets/Kaede.webp"
            alt="Lily"
            width={44}
            height={44}
            className="size-11 rounded-full object-cover"
          />
        </Link>

        <div
          id="primary-navigation"
          className={cn(
            "flex items-center gap-1",
            "max-[761px]:absolute max-[761px]:top-[calc(100%+8px)] max-[761px]:right-0 max-[761px]:left-0 max-[761px]:hidden max-[761px]:flex-col max-[761px]:items-stretch max-[761px]:rounded-2xl max-[761px]:border max-[761px]:border-[color-mix(in_srgb,var(--color-text-primary)_10%,transparent)] max-[761px]:bg-(--color-surface) max-[761px]:p-2.5 max-[761px]:shadow-[0_12px_32px_rgb(0_0_0/0.2)]",
            isOpen &&
              "max-[761px]:flex animate-in fade-in slide-in-from-top-1.5 duration-200 min-[761px]:animate-none motion-reduce:animate-none",
          )}
        >
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              to={href}
              className={cn(
                "rounded-full px-3.5 py-2 font-(family-name:--font-hand) font-normal text-[1.25rem] text-[color-mix(in_srgb,var(--color-text-primary)_65%,transparent)] no-underline transition-colors duration-200 motion-reduce:transition-none max-[761px]:rounded-[10px] max-[761px]:py-3",
                isActive(href) &&
                  "bg-[color-mix(in_srgb,var(--color-text-primary)_7%,transparent)] text-(--color-text-primary)",
                "hover:bg-[color-mix(in_srgb,var(--color-primary)_12%,transparent)] hover:text-(--color-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)",
              )}
              aria-current={isActive(href) ? "page" : undefined}
              onClick={closeMenu}
            >
              {label}
            </Link>
          ))}

          <div className="mt-1.5 hidden max-[761px]:grid" onClick={closeMenu}>
            {authButton}
          </div>
        </div>

        <div className="flex items-center gap-2.5 justify-self-end">
          <div className="max-[761px]:hidden">{authButton}</div>

          {user && (
            <ProfileMenu user={user} onOpen={closeMenu} onLogout={logout} />
          )}

          <button
            type="button"
            className="hidden size-10 cursor-pointer place-items-center rounded-[10px] text-(--color-text-primary) hover:bg-[color-mix(in_srgb,var(--color-text-primary)_7%,transparent)] max-[761px]:grid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)"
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
