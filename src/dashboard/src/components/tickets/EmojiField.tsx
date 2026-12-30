import { useState } from "react";
import { EmojiPicker } from "frimousse";
import { PlusIcon, XIcon } from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import { Input } from "@/components/ui/input";
import { DiscordText, IconAction } from "./TicketShared";

export function EmojiField({
  value,
  onChange,
  allowServerEmoji,
}: {
  value: string;
  onChange: (v: string) => void;
  /** Also accept a pasted <:name:id>. Channel names can't use these. */
  allowServerEmoji?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          shape="rounded"
          className="size-10 px-0"
          aria-label={value ? "Change emoji" : "Add emoji"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {value ? <DiscordText text={value} /> : <PlusIcon />}
        </Button>
        {value && (
          <IconAction label="Remove emoji" onClick={() => pick("")}>
            <XIcon />
          </IconAction>
        )}
      </div>
      {open && (
        <div className="grid gap-2 rounded-xl border border-(--color-border) bg-(--color-surface) p-2">
          <EmojiPicker.Root
            columns={8}
            onEmojiSelect={({ emoji }) => pick(emoji)}
            className="flex h-72 w-full flex-col gap-2"
          >
            <EmojiPicker.Search
              autoFocus
              aria-label="Search emoji"
              placeholder="Search emoji"
              className="h-10 rounded-lg border border-(--color-border) bg-(--color-bg) px-3 text-sm text-(--color-text-primary) outline-none focus-visible:border-(--color-accent)"
            />
            <EmojiPicker.Viewport className="relative flex-1 outline-none">
              <EmojiPicker.Loading className="absolute inset-0 grid place-items-center text-sm text-(--color-text-secondary)">
                Loading emoji…
              </EmojiPicker.Loading>
              <EmojiPicker.Empty className="absolute inset-0 grid place-items-center text-sm text-(--color-text-secondary)">
                No emoji found.
              </EmojiPicker.Empty>
              <EmojiPicker.List
                className="select-none"
                components={{
                  CategoryHeader: ({ category, ...props }) => (
                    <div
                      {...props}
                      className="bg-(--color-surface) px-1 py-1 text-xs font-medium text-(--color-text-secondary)"
                    >
                      {category.label}
                    </div>
                  ),
                  Emoji: ({ emoji, ...props }) => (
                    <button
                      {...props}
                      className="grid h-9 flex-1 cursor-pointer place-items-center rounded-lg text-xl data-[active]:bg-(--color-accent-light)"
                    >
                      {emoji.emoji}
                    </button>
                  ),
                }}
              />
            </EmojiPicker.Viewport>
          </EmojiPicker.Root>
          {allowServerEmoji && (
            <Input
              aria-label="Server emoji code"
              maxLength={64}
              placeholder="Or paste a server emoji: <:name:id>"
              value={value.startsWith("<") ? value : ""}
              onChange={(e) => onChange(e.target.value.trim())}
            />
          )}
        </div>
      )}
    </div>
  );
}
