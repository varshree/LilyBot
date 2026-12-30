import { useState, type ReactNode } from "react";
import Markdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { ImageIcon } from "@phosphor-icons/react";
import Button from "@/components/button/Button";
import { Input } from "@/components/ui/input";
import type { Panel } from "@/hooks/types";
import { Modal, Row } from "./TicketShared";

/** Custom emoji (<:name:id>) become markdown images. */
const withEmoji = (text: string) =>
  text.replace(
    /<(a?):(\w+):(\d+)>/g,
    (_, a, name, id) =>
      `![${name}](https://cdn.discordapp.com/emojis/${id}.${a ? "gif" : "png"})`,
  );

function DiscordMarkdown({ text }: { text: string }) {
  const source = withEmoji(text);
  return (
    <div className="space-y-1 break-words [&_blockquote]:border-l-4 [&_blockquote]:border-(--color-border) [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-(--color-bg) [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.85em] [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-(--color-bg) [&_pre]:p-2 [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          // Links are inert here, so a click edits instead of leaving the page.
          a: ({ children }) => (
            <span className="text-(--color-primary)">{children}</span>
          ),
          img: ({ src, alt }) =>
            String(src).startsWith("https://cdn.discordapp.com/emojis/") ? (
              <img
                src={src}
                alt={alt}
                className="inline-block size-5 rounded p-px align-text-bottom bg-[color:light-dark(var(--color-text-primary),transparent)]"
              />
            ) : (
              <>{alt}</>
            ),
          // In Discord, __text__ is underline, not bold.
          strong: ({ node, children }) =>
            source.startsWith("__", node?.position?.start.offset) ? (
              <u>{children}</u>
            ) : (
              <strong>{children}</strong>
            ),
        }}
      >
        {source}
      </Markdown>
    </div>
  );
}

const field =
  "w-full rounded border border-(--color-accent) bg-(--color-bg) px-2 py-1 text-(--color-text-primary) outline-none";

/** Shows a preview; click (or Enter) swaps in an input. */
function Editable({
  label,
  value,
  onChange,
  maxLength,
  multiline,
  className = "",
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
  multiline?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    const props = {
      autoFocus: true,
      "aria-label": label,
      placeholder: label,
      maxLength,
      value,
      onChange: (e: { target: { value: string } }) => onChange(e.target.value),
      onBlur: () => setEditing(false),
    };
    return multiline ? (
      <textarea
        {...props}
        rows={6}
        className={`${field} resize-y ${className}`}
      />
    ) : (
      <input
        {...props}
        className={`${field} ${className}`}
        onKeyDown={(e) =>
          (e.key === "Enter" || e.key === "Escape") && setEditing(false)
        }
      />
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Edit ${label.toLowerCase()}`}
      onClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setEditing(true);
        }
      }}
      className={`cursor-text rounded border border-dashed border-transparent px-2 py-1 hover:border-(--color-text-secondary) focus-visible:border-(--color-accent) focus-visible:outline-none ${className}`}
    >
      {value ? (
        (children ?? value)
      ) : (
        <span className="text-(--color-text-secondary)">
          Add {label.toLowerCase()}
        </span>
      )}
    </div>
  );
}

function ThumbnailDialog({
  url,
  onApply,
  onClose,
}: {
  url: string;
  onApply: (v: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(url);
  // The URL that last loaded or failed, so typing resets the status.
  const [loaded, setLoaded] = useState("");
  const [failed, setFailed] = useState("");
  const next = draft.trim();
  const isWeb = /^https?:\/\//i.test(next);
  const ready = isWeb && loaded === next;
  const apply = (value: string) => {
    onApply(value);
    onClose();
  };

  return (
    <Modal title="Thumbnail" onClose={onClose}>
      <div className="grid gap-4">
        <Row label="Image URL">
          <Input
            autoFocus
            type="url"
            maxLength={500}
            placeholder="https://..."
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setFailed("");
              setLoaded("");
            }}
            onKeyDown={(e) => e.key === "Enter" && ready && apply(next)}
            className="h-11"
          />
        </Row>
        <div className="grid h-48 place-items-center overflow-hidden rounded-xl border border-dashed border-(--color-border) p-2 text-sm text-muted-foreground">
          {isWeb && failed !== next ? (
            <img
              key={next}
              src={next}
              alt="Thumbnail preview"
              onLoad={() => setLoaded(next)}
              onError={() => setFailed(next)}
              className="max-h-44 max-w-full object-contain"
            />
          ) : (
            <p>
              {!next
                ? "Paste an image link to preview it."
                : isWeb
                  ? "That link didn't load as an image."
                  : "The link must start with https:// or http://."}
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {url && (
            <Button
              variant="secondary"
              size="sm"
              className="mr-auto"
              onClick={() => apply("")}
            >
              Remove
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" disabled={!ready} onClick={() => apply(next)}>
            Set thumbnail
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function Thumbnail({
  url,
  onChange,
}: {
  url: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState("");

  return (
    <>
      <button
        type="button"
        aria-label={url ? "Change thumbnail" : "Add thumbnail"}
        onClick={() => setOpen(true)}
        className="grid size-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded border border-dashed border-(--color-border) text-(--color-text-secondary) hover:border-(--color-text-primary)"
      >
        {url && failed !== url ? (
          <img
            src={url}
            alt="Thumbnail preview"
            onError={() => setFailed(url)}
            className="size-full object-cover"
          />
        ) : (
          <span className="grid justify-items-center gap-1 text-xs">
            <ImageIcon className="size-6" />
            {url ? "Can't load" : "Add image"}
          </span>
        )}
      </button>
      {open && (
        <ThumbnailDialog
          url={url}
          onApply={onChange}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function DiscordEmbedEditor({
  panel,
  onChange,
  children,
}: {
  panel: Panel;
  onChange: (patch: Partial<Panel>) => void;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl bg-(--color-bg) p-3 text-sm text-(--color-text-primary)">
      <div className="flex flex-col-reverse gap-3 rounded border-l-4 border-(--color-accent) bg-(--color-surface) p-3 sm:flex-row">
        <div className="min-w-0 flex-1 space-y-1">
          <Editable
            label="Title"
            maxLength={256}
            value={panel.title ?? ""}
            onChange={(title) => onChange({ title })}
            className="text-base font-semibold text-(--color-text-primary)"
          >
            <DiscordMarkdown text={panel.title ?? ""} />
          </Editable>
          <Editable
            label="Description"
            multiline
            maxLength={4000}
            value={panel.description ?? ""}
            onChange={(description) => onChange({ description })}
          >
            <DiscordMarkdown text={panel.description ?? ""} />
          </Editable>
          <Editable
            label="Footer"
            maxLength={2048}
            value={panel.footer_text ?? ""}
            onChange={(footer_text) => onChange({ footer_text })}
            className="text-xs text-(--color-text-secondary)"
          />
        </div>
        <Thumbnail
          url={panel.thumbnail_url ?? ""}
          onChange={(thumbnail_url) => onChange({ thumbnail_url })}
        />
      </div>
      {children}
    </div>
  );
}
