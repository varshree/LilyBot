import { Menu } from "@base-ui/react/menu";
import { LogOut } from "lucide-react";
import type { User } from "../../hooks/useAuth";

type Props = {
  user: User;
  onOpen: () => void;
  onLogout: () => void;
};

export default function ProfileMenu({ user, onOpen, onLogout }: Props) {
  const name = user.global_name ?? user.username;

  return (
    <Menu.Root modal={false} onOpenChange={(open) => open && onOpen()}>
      <Menu.Trigger
        aria-label={`Account menu for ${name}`}
        className="flex cursor-pointer rounded-full border border-[color-mix(in_srgb,var(--color-text-primary)_10%,transparent)] p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)"
      >
        <img
          src={user.avatar_url}
          alt=""
          width={36}
          height={36}
          className="size-9 rounded-full"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={14}
          className="z-[1001]"
        >
          <Menu.Popup className="animate-in fade-in slide-in-from-top-1.5 w-55 rounded-2xl border border-[color-mix(in_srgb,var(--color-text-primary)_10%,transparent)] bg-(--color-surface) p-2 text-(--color-text-primary) shadow-[0_12px_32px_rgb(0_0_0/0.2)] outline-none duration-200 motion-reduce:animate-none">
            <div className="mb-1.5 flex flex-col border-b border-[color-mix(in_srgb,var(--color-text-primary)_10%,transparent)] px-2.5 pt-2 pb-2.5 [overflow-wrap:anywhere]">
              <strong>{name}</strong>
              <span className="text-[0.85rem] text-[color-mix(in_srgb,var(--color-text-primary)_65%,transparent)]">
                @{user.username}
              </span>
            </div>
            <Menu.Item
              className="flex w-full cursor-pointer items-center gap-2 rounded-[10px] p-2.5 data-highlighted:bg-[color-mix(in_srgb,var(--color-text-primary)_7%,transparent)] outline-none focus-visible:outline-2 focus-visible:outline-(--color-primary)"
              onClick={onLogout}
            >
              <LogOut size={16} />
              Log out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
