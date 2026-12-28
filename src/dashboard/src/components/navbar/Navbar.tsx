import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import {
  ListIcon,
  SignOutIcon,
  SquaresFourIcon,
  XIcon,
  DiscordLogoIcon,
} from "@phosphor-icons/react";
import Button from "../button/Button";
import { LOGIN_URL, useAuth } from "../../hooks/useAuth";
import { cn } from "@/lib/utils";

import { NAV_LINKS } from "../../configs/navbar";

const DASHBOARD_PATH = "/dashboard";

const AVATAR_CLASS =
  "absolute -left-11 z-10 flex size-[76px] shrink-0 cursor-pointer items-center justify-center rounded-full p-[5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)";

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
      <Button size="sm" href={DASHBOARD_PATH} icon={<ListIcon size={16} />}>
        Dashboard
      </Button>
    ) : (
      <Button size="sm" href={LOGIN_URL} icon={<DiscordLogoIcon />}>
        Login
      </Button>
    );

  const avatar = (
    <>
      <img
        src={user?.avatar_url ?? "/assets/Kaede.webp"}
        alt=""
        width={66}
        height={66}
        className="size-full rounded-full object-cover"
      />

      {user?.avatar_decoration && (
        <img
          src={user.avatar_decoration.asset}
          alt=""
          className="pointer-events-none absolute top-1/2 left-1/2 size-[79px] max-w-none -translate-x-1/2 -translate-y-1/2"
        />
      )}
    </>
  );

  return (
    <nav
      className="sticky top-0 z-[1000] w-full px-4 py-3 max-[930px]:px-8"
      aria-label="Main"
    >
      <div className="relative isolate mx-auto grid h-16 max-w-[880px] grid-cols-[1fr_auto_1fr] items-center rounded-[20px] pr-3.5 pl-5 max-[761px]:flex max-[761px]:h-[58px] max-[761px]:justify-between max-[761px]:rounded-2xl">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            filter:
              "drop-shadow(0 0 1px color-mix(in srgb, var(--color-text-primary) 18%, transparent)) drop-shadow(0 8px 14px rgb(0 0 0 / 0.14))",
          }}
        >
          <div className="absolute inset-0 rounded-[20px] bg-(--color-surface) max-[761px]:rounded-2xl" />
          <div className="absolute top-1/2 -left-6 size-[76px] -translate-y-1/2 rounded-full bg-(--color-surface)" />
        </div>

        <div className="relative flex min-w-0 items-center justify-self-start">
          {user ? (
            <BaseMenu.Root>
              <BaseMenu.Trigger
                className={AVATAR_CLASS}
                aria-label="Account menu"
                onClick={closeMenu}
              >
                {avatar}
              </BaseMenu.Trigger>

              <BaseMenu.Portal>
                <BaseMenu.Positioner
                  align="start"
                  sideOffset={6}
                  className="z-[1001] outline-none"
                >
                  <BaseMenu.Popup className="min-w-40 rounded-xl border border-(--color-border) bg-(--color-surface) p-1 text-(--color-text-primary) shadow-[0_8px_24px_rgb(0_0_0/0.2)] outline-none">
                    <BaseMenu.Item
                      onClick={logout}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-[0.95rem] outline-none data-highlighted:bg-(--btn-secondary-bg)"
                    >
                      <SignOutIcon className="size-4" aria-hidden />
                      Logout
                    </BaseMenu.Item>
                  </BaseMenu.Popup>
                </BaseMenu.Positioner>
              </BaseMenu.Portal>
            </BaseMenu.Root>
          ) : (
            <Link
              to="/"
              className={AVATAR_CLASS}
              onClick={closeMenu}
              aria-label="Home"
            >
              {avatar}
            </Link>
          )}

          <Link
            to="/"
            className="ml-9 flex min-w-0 flex-col rounded-md font-(family-name:--font-hand) leading-none no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)"
            onClick={closeMenu}
          >
            <span className="truncate text-[1.3rem] text-(--color-text-primary)">
              {user?.global_name ?? user?.username ?? "Lily"}
            </span>

            {user && (
              <span className="mt-1 truncate text-[0.8rem] text-[color-mix(in_srgb,var(--color-text-primary)_65%,transparent)]">
                @{user.username}
              </span>
            )}
          </Link>
        </div>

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
                isActive(href) && "text-(--color-text-primary)",
                "hover:text-(--color-text-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)",
              )}
              aria-current={isActive(href) ? "page" : undefined}
              onClick={closeMenu}
            >
              {label}
            </Link>
          ))}

          <div
            className="mt-1.5 hidden max-[761px]:flex max-[761px]:flex-col"
            onClick={closeMenu}
          >
            {authButton}
          </div>
        </div>

        <div className="flex items-center gap-2.5 justify-self-end">
          <div className="max-[761px]:hidden">{authButton}</div>

          <button
            type="button"
            className="hidden size-10 cursor-pointer place-items-center rounded-[10px] text-(--color-text-primary) hover:bg-[color-mix(in_srgb,var(--color-text-primary)_7%,transparent)] max-[761px]:grid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)"
            onClick={() => setIsOpen((open) => !open)}
            aria-label="Toggle navigation"
            aria-expanded={isOpen}
            aria-controls="primary-navigation"
          >
            {isOpen ? <XIcon size={22} /> : <SquaresFourIcon size={22} />}
          </button>
        </div>
      </div>
    </nav>
  );
}
