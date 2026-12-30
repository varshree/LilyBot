import { Link, useLocation } from "react-router";
import { CaretDownIcon, UsersIcon } from "@phosphor-icons/react";
import {
  BrowserIcon,
  CalendarXIcon,
  ClipboardTextIcon,
  ClockCounterClockwiseIcon,
  GavelIcon,
  GearIcon,
  KeyIcon,
  LockIcon,
  MedalIcon,
  PaletteIcon,
  ProhibitIcon,
  ScalesIcon,
  ShieldIcon,
  ShieldWarningIcon,
  SlidersHorizontalIcon,
  SquaresFourIcon,
  TagIcon,
  TargetIcon,
  TicketIcon,
  TrayIcon,
  TrendUpIcon,
  UserMinusIcon,
  WarningIcon,
  ShieldCheckIcon,
  FlowerIcon,
  type Icon,
} from "@phosphor-icons/react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
  SidebarFooter,
} from "@/components/ui/sidebar";
import type { Guild, NavSection } from "@/hooks/types";
import { useAuth } from "../../hooks/useAuth";

const interactive =
  "border border-transparent text-(--color-text-secondary)! hover:bg-(--btn-secondary-bg)! hover:text-(--color-text-primary)!";

const active =
  "data-active:bg-origin-border data-active:bg-linear-to-b data-active:from-[color-mix(in_srgb,var(--btn-primary-bg),white_12%)] data-active:to-[color-mix(in_srgb,var(--btn-primary-bg-hover),black_10%)] data-active:text-(--btn-primary-text)! data-active:border-white/20 data-active:font-medium";

const item = `${interactive} ${active} h-10! gap-2.5! rounded-xl! px-2.5! text-[0.95rem]! [&_svg]:size-[1.125rem]! max-md:h-11! max-md:text-base!`;

const subItem = `${interactive} ${active} h-9! translate-x-0! gap-2.5! rounded-xl! pl-[2.375rem]! text-[0.95rem]! [&>svg]:size-4! [&>svg]:text-current! max-md:h-10!`;
const NAV_ICONS: Record<string, Icon> = {
  "squares-four": SquaresFourIcon,
  gear: GearIcon,
  "shield-warning": ShieldWarningIcon,
  ticket: TicketIcon,
  "clipboard-text": ClipboardTextIcon,
  lock: LockIcon,
  shield: ShieldIcon,
  gavel: GavelIcon,
  scales: ScalesIcon,
  users: UsersIcon,
  medal: MedalIcon,
  "clock-counter-clockwise": ClockCounterClockwiseIcon,
  target: TargetIcon,
  warning: WarningIcon,
  "calendar-x": CalendarXIcon,
  tray: TrayIcon,
  "user-minus": UserMinusIcon,
  browser: BrowserIcon,
  prohibit: ProhibitIcon,
  "trend-up": TrendUpIcon,
  tag: TagIcon,
  palette: PaletteIcon,
  "sliders-horizontal": SlidersHorizontalIcon,
  key: KeyIcon,
  "shield-check": ShieldCheckIcon,
  flower: FlowerIcon,
};

function bannerUrl({ id, banner }: Guild) {
  if (!banner) return null;
  if (banner.startsWith("http")) return banner;
  const ext = banner.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/banners/${id}/${banner}.${ext}?size=512`;
}

function GuildHeader({ guild }: { guild: Guild }) {
  const banner = bannerUrl(guild);

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden ${
        banner ? "h-36 bg-black text-white" : "border-b border-sidebar-border"
      }`}
    >
      {banner && (
        <>
          <img
            src={banner}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-b from-black/70 via-transparent to-black/60" />
        </>
      )}

      <div className="relative flex items-center gap-2 p-3 max-md:pr-12">
        {guild.icon_url && (
          <img
            src={guild.icon_url}
            alt=""
            className="size-7 shrink-0 rounded-full"
          />
        )}
        <span className="truncate text-base font-semibold" title={guild.name}>
          {guild.name}
        </span>
      </div>

      {guild.member_count != null && (
        <div className="relative m-3 flex items-center gap-2 self-start rounded-full bg-black/60 px-3 py-1 text-sm text-white">
          <UsersIcon className="size-4" />
          {guild.member_count.toLocaleString()} members
        </div>
      )}
    </div>
  );
}

export default function DashboardSidebar({
  sections,
  guild,
}: {
  sections: NavSection[];
  guild?: Guild;
}) {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const closeMobile = () => setOpenMobile(false);
  const { user } = useAuth();

  return (
    <Sidebar
      variant="floating"
      className="**:data-[slot=sidebar-inner]:overflow-hidden **:data-[slot=sidebar-inner]:rounded-2xl"
    >
      {guild ? (
        <SidebarHeader className="p-0">
          <GuildHeader guild={guild} />
        </SidebarHeader>
      ) : (
        <SidebarHeader className="px-3 pt-3">
          <Link
            to="/"
            onClick={closeMobile}
            className="px-2 py-1 font-(family-name:--font-hand) text-[2rem]"
          >
            Lily
          </Link>
        </SidebarHeader>
      )}

      <SidebarContent className="gap-1 py-1">
        {sections.map((section) => (
          <SidebarGroup key={section.title} className="px-2.5 py-1">
            <SidebarGroupLabel className="h-8 px-2.5 text-xs text-(--color-text-secondary)">
              {section.title}
            </SidebarGroupLabel>

            <SidebarMenu className="gap-0.5">
              {section.items.map((entry) => {
                const EntryIcon = NAV_ICONS[entry.icon];
                return entry.children.length > 0 ? (
                  <Collapsible
                    key={entry.id}
                    defaultOpen={entry.children.some(
                      (c) => c.path === pathname,
                    )}
                    render={<SidebarMenuItem />}
                  >
                    <CollapsibleTrigger
                      render={<SidebarMenuButton className={`group ${item}`} />}
                    >
                      <EntryIcon />
                      <span>{entry.label}</span>
                      <CaretDownIcon className="ml-auto transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none" />
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <SidebarMenuSub className="mx-0 translate-x-0 gap-0.5 border-l-0 px-0 pt-0.5">
                        {entry.children.map((child) => {
                          const ChildIcon = NAV_ICONS[child.icon];
                          return (
                            <SidebarMenuSubItem key={child.id}>
                              <SidebarMenuSubButton
                                className={subItem}
                                isActive={pathname === child.path}
                                render={
                                  <Link
                                    to={child.path!}
                                    onClick={closeMobile}
                                  />
                                }
                              >
                                {ChildIcon && <ChildIcon />}
                                <span>{child.label}</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </Collapsible>
                ) : (
                  <SidebarMenuItem key={entry.id}>
                    <SidebarMenuButton
                      className={item}
                      isActive={pathname === entry.path}
                      render={<Link to={entry.path!} onClick={closeMobile} />}
                    >
                      <EntryIcon />
                      <span>{entry.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      {user && (
        <SidebarFooter className="p-3">
          <div className="flex items-center gap-2.5 px-1">
            <div className="relative size-9 shrink-0">
              <img
                src={user.avatar_url}
                alt=""
                className="size-full rounded-full object-cover"
              />

              {user.avatar_decoration && (
                <img
                  src={user.avatar_decoration.asset}
                  alt=""
                  className="pointer-events-none absolute top-1/2 left-1/2 size-11 max-w-none -translate-x-1/2 -translate-y-1/2"
                />
              )}
            </div>

            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-[0.95rem] font-medium">
                {user.global_name ?? user.username}
              </span>
              <span className="truncate text-xs text-(--color-text-secondary)">
                @{user.username}
              </span>
            </div>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
