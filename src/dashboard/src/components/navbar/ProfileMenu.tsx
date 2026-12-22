import { useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import type { User } from "../../hooks/useAuth";
import styles from "./Navbar.module.css";

type Props = {
  user: User;
  onOpen: () => void;
  onLogout: () => void;
};

export default function ProfileMenu({ user, onOpen, onLogout }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const name = user.global_name ?? user.username;

  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      triggerRef.current?.focus();
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const toggle = () => {
    if (!isOpen) onOpen();
    setIsOpen(!isOpen);
  };

  return (
    <div ref={rootRef} className={styles.profile}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.profileButton}
        onClick={toggle}
        aria-label={`Account menu for ${name}`}
        aria-expanded={isOpen}
        aria-controls="profile-menu"
      >
        <img src={user.avatar_url} alt="" width={36} height={36} />
      </button>

      {isOpen && (
        <div id="profile-menu" className={styles.dropdown}>
          <div className={styles.identity}>
            <strong>{name}</strong>
            <span>@{user.username}</span>
          </div>
          <button type="button" className={styles.logout} onClick={onLogout}>
            <LogOut size={16} />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
