import { Link, useLocation } from "react-router";
import { ChevronRight } from "lucide-react";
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
import type { NavSection } from "../../hooks/useDashboard";
import { useAuth } from "../../hooks/useAuth";

export default function DashboardSidebar({
  sections,
}: {
  sections: NavSection[];
}) {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const closeMobile = () => setOpenMobile(false);
  const { user } = useAuth();

  return (
    <Sidebar>
      <SidebarHeader>
        <Link
          to="/"
          className="px-2 py-1 font-(family-name:--font-hand) text-[1.5rem]"
        >
          Lily
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.title}>
            <SidebarGroupLabel className="font-(family-name:--font-hand) text-base">
              {section.title}
            </SidebarGroupLabel>

            <SidebarMenu>
              {section.items.map((item) =>
                item.children.length > 0 ? (
                  <Collapsible
                    key={item.id}
                    defaultOpen={item.children.some((c) => c.path === pathname)}
                    render={<SidebarMenuItem />}
                  >
                    <CollapsibleTrigger
                      render={<SidebarMenuButton className="group" />}
                    >
                      <DynamicIcon name={item.icon} />
                      <span>{item.label}</span>
                      <ChevronRight className="ml-auto transition-transform group-data-panel-open:rotate-90 motion-reduce:transition-none" />
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.children.map((child) => (
                          <SidebarMenuSubItem key={child.id}>
                            <SidebarMenuSubButton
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
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={pathname === item.path}
                      render={<Link to={item.path!} onClick={closeMobile} />}
                    >
                      <DynamicIcon name={item.icon} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ),
              )}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      {user && (
        <SidebarFooter>
          <div className="flex items-center gap-3 rounded-xl border border-sidebar-border p-3">
            <div className="relative size-10 shrink-0">
              <img
                src={user.avatar_url}
                alt=""
                className="size-full rounded-full object-cover"
              />

              {user.avatar_decoration && (
                <img
                  src={user.avatar_decoration.asset}
                  alt=""
                  className="pointer-events-none absolute top-1/2 left-1/2 size-12 max-w-none -translate-x-1/2 -translate-y-1/2"
                />
              )}
            </div>

            <div className="flex min-w-0 flex-col font-(family-name:--font-hand) leading-tight">
              <span className="truncate text-[1.15rem]">
                {user.global_name ?? user.username}
              </span>
              <span className="truncate text-[0.8rem] opacity-65">
                @{user.username}
              </span>
            </div>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
