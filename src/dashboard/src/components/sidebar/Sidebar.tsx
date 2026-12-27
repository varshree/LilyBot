import { Link, useLocation } from "react-router";
import { ChevronRight, Users } from "lucide-react";
import { DynamicIcon } from "lucide-react/dynamic";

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
import type { Guild, NavSection } from "../../hooks/useDashboard";
import { useAuth } from "../../hooks/useAuth";

const item =
  "h-10! gap-2.5! rounded-lg! px-2.5! text-[0.925rem]! [&_svg]:size-[1.125rem]! max-md:h-11! max-md:text-base!";

const subItem =
  "h-9! gap-2.5! rounded-lg! text-sm! [&_svg]:size-4! max-md:h-10! max-md:text-[0.925rem]!";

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
          <Users className="size-4" />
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
    <Sidebar>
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

      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.title} className="px-3">
            <SidebarGroupLabel className="h-9 px-3 font-(family-name:--font-hand) text-lg">
              {section.title}
            </SidebarGroupLabel>

            <SidebarMenu className="gap-1">
              {section.items.map((entry) =>
                entry.children.length > 0 ? (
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
                      <DynamicIcon name={entry.icon} />
                      <span>{entry.label}</span>
                      <ChevronRight className="ml-auto transition-transform group-data-panel-open:rotate-90 motion-reduce:transition-none" />
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <SidebarMenuSub className="gap-1">
                        {entry.children.map((child) => (
                          <SidebarMenuSubItem key={child.id}>
                            <SidebarMenuSubButton
                              className={subItem}
                              isActive={pathname === child.path}
                              render={
                                <Link to={child.path} onClick={closeMobile} />
                              }
                            >
                              <DynamicIcon name={child.icon} />
                              <span>{child.label}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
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
                      <DynamicIcon name={entry.icon} />
                      <span>{entry.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ),
              )}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      {user && (
        <SidebarFooter className="p-3">
          <div className="flex items-center gap-3 rounded-2xl border border-sidebar-border p-3">
            <div className="relative size-12 shrink-0">
              <img
                src={user.avatar_url}
                alt=""
                className="size-full rounded-full object-cover"
              />

              {user.avatar_decoration && (
                <img
                  src={user.avatar_decoration.asset}
                  alt=""
                  className="pointer-events-none absolute top-1/2 left-1/2 size-14.5 max-w-none -translate-x-1/2 -translate-y-1/2"
                />
              )}
            </div>

            <div className="flex min-w-0 flex-col font-(family-name:--font-hand) leading-tight">
              <span className="truncate text-[1.3rem]">
                {user.global_name ?? user.username}
              </span>
              <span className="truncate text-[0.95rem] opacity-65">
                @{user.username}
              </span>
            </div>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
