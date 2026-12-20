"use client";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Copy,
  Trash2,
  Plus,
  Pilcrow,
  Heading,
  ImagePlus,
  Link2,
  Share2,
  List,
  Quote,
  CodeXml,
  Minus,
  FileCode2,
} from "lucide-react";
import { uploadedImage } from "../blogs/images";
import { useSiteLinks } from "@/components/SiteLink";
import LinkLogo from "@/components/LinkLogo";
import { available, socialKeys } from "../blogs/social";
import { catalog, keys, type Key } from "../site-links/model";
import {
  templates,
  media,
  parseBody,
  serialize,
  linkPattern,
  type Block,
  type Kind,
} from "./blocks";
import s from "./blocks.module.css";

type Upload = (file: File, done: (src: string, alt: string) => void) => void;
type Props = {
  dock: HTMLElement | null;
  body: string;
  postId: string;
  onChange: (body: string) => void;
  upload: Upload;
};
function SocialPicker({ raw, update }: { raw: string; update: (value: string) => void }) {
  const links = useSiteLinks();
  const selected = socialKeys(raw) ?? [];
  const choices = keys.filter(key => available(key, links));
  function toggle(key: Key) {
    const next = selected.includes(key) ? selected.filter(k => k !== key) : [...selected, key];
    update("{{links:" + next.join(",") + "}}");
  }
  return (
    <div className={s.socialPicker}>
      <span>{choices.length ? "Select one link or several, in display order." : "Add destinations in Admin → Links first."}</span>
      <div>
        {choices.map(key => (
          <button key={key} type="button" title={links[key]} aria-pressed={selected.includes(key)} onClick={() => toggle(key)}>
            <LinkLogo name={key} />
            {selected.includes(key) && (selected.filter(k => choices.includes(k)).indexOf(key) + 1) + ". "}
            {catalog[key][0]}
          </button>
        ))}
        {selected.filter(key => !choices.includes(key)).map(key => (
          <button key={key} type="button" onClick={() => toggle(key)}>Remove hidden {catalog[key][0]}</button>
        ))}
      </div>
      <a href="/admin#links" target="_blank" rel="noopener noreferrer">Manage links ↗</a>
    </div>
  );
}
function Fields({
  block,
  postId,
  update,
  upload,
}: {
  block: Block;
  postId: string;
  update: (raw: string) => void;
  upload: Upload;
}) {
  const { kind, raw } = block;
  if (kind === "Social links") return <SocialPicker raw={raw} update={update} />;
  if (kind === "Divider") return <hr />;
  if (kind === "Image" || kind === "Link") {
    const parts = raw.match(linkPattern);
    if (parts) {
      const label = parts[1].replace(/\\(.)/g, "$1"),
        url = parts[2],
        image = kind === "Image";
      return (
        <div className={s.media}>
          {image &&
            (uploadedImage(url, postId) || url.startsWith("https://")) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={label} referrerPolicy="no-referrer" />
            )}
          {image && (
            <label className={s.file}>
              {url ? "Replace image" : "Upload image"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file)
                    upload(file, (src, alt) =>
                      update(media("Image", label || alt, src)),
                    );
                }}
              />
            </label>
          )}
          <input
            aria-label={image ? "Alt text" : "Link text"}
            placeholder={image ? "Describe the image" : "Link text"}
            value={label}
            onChange={(e) => update(media(kind, e.target.value, url))}
          />
          <input
            aria-label={image ? "Image URL" : "Link URL"}
            placeholder="https://"
            value={url}
            onChange={(e) => update(media(kind, label, e.target.value))}
          />
        </div>
      );
    }
  }
  if (kind === "Heading") {
    const prefix = raw.split(" ")[0];
    return (
      <div className={s.heading}>
        <select
          aria-label="Heading level"
          value={prefix.length}
          onChange={(e) =>
            update(
              "#".repeat(Number(e.target.value)) + raw.slice(prefix.length),
            )
          }
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              H{n}
            </option>
          ))}
        </select>
        <input
          aria-label="Heading"
          placeholder="Heading"
          value={raw.slice(prefix.length + 1)}
          onChange={(e) => update(prefix + " " + e.target.value)}
        />
      </div>
    );
  }
  const prefix = kind === "List" ? "- " : kind === "Quote" ? "> " : "";
  const code = kind === "Code";
  const text = code
    ? raw.slice(raw.indexOf("\n") + 1, -4)
    : raw
        .split("\n")
        .map((l) => l.slice(prefix.length))
        .join("\n");
  return (
    <textarea
      aria-label={kind}
      rows={Math.max(code ? 4 : 2, text.split("\n").length)}
      placeholder={kind === "List" ? "One item per line" : kind + "…"}
      value={text}
      onChange={(e) =>
        update(
          code
            ? raw.slice(0, raw.indexOf("\n") + 1) + e.target.value + "\n```"
            : e.target.value
                .split("\n")
                .map((l) => prefix + l)
                .join("\n"),
        )
      }
    />
  );
}

function Card({
  block,
  children,
  duplicate,
  remove,
  insert,
}: {
  block: Block;
  children: React.ReactNode;
  duplicate: () => void;
  remove: () => void;
  insert: (kind: Kind) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id });
  return (
    <section
      ref={setNodeRef}
      data-block-id={block.id}
      className={s.card}
      data-kind={block.kind}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        zIndex: isDragging ? 2 : undefined,
      }}
    >
      <div className={s.actions}>
        <button
          type="button"
          {...attributes}
          {...listeners}
          className={s.handle}
          aria-label={"Move " + block.kind}
        >
          <GripVertical />
        </button>
        <span>{block.kind}</span>
        <label title="Insert after">
          <Plus />
          <select
            aria-label="Insert after"
            value=""
            onChange={(e) => insert(e.target.value as Kind)}
          >
            <option disabled value="">
              Add block
            </option>
            {options}
          </select>
        </label>
        <button type="button" title="Duplicate" onClick={duplicate}>
          <Copy />
        </button>
        <button type="button" title="Remove" onClick={remove}>
          <Trash2 />
        </button>
      </div>
      {children}
    </section>
  );
}
const icons = {
  Paragraph: Pilcrow,
  Heading,
  Image: ImagePlus,
  Link: Link2,
  "Social links": Share2,
  List,
  Quote,
  Code: CodeXml,
  Divider: Minus,
  Markdown: FileCode2,
};
const options = Object.keys(templates).map((k) => <option key={k}>{k}</option>);
export default function BlockEditor({
  body,
  postId,
  onChange,
  upload,
  dock,
}: Props) {
  const [mode, setMode] = useState("Split");
  const [blocks, set] = useState(() => parseBody(body));
  const serial = useRef(0);
  const canvas = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLTextAreaElement>(null);
  function changeSource(value: string) {
    set(parseBody(value));
    onChange(value);
  }
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  function commit(next: Block[], structural = false) {
    // Keep whitespace from source edits unless the block order changes.
    const tail = body.slice(serialize(blocks, "").length);
    const result = structural
      ? next.map((b, i) => ({ ...b, gap: i ? "\n\n" : "" }))
      : next;
    set(result);
    onChange(serialize(result, tail));
  }
  function insert(kind: Kind, index = blocks.length, raw = templates[kind]) {
    const next = blocks.slice();
    const id = "new" + serial.current++;
    next.splice(index, 0, { id, kind, raw, gap: "" });
    commit(next, true);
    requestAnimationFrame(() => {
      const card = canvas.current?.querySelector(
        '[data-block-id="' + id + '"]',
      );
      card?.scrollIntoView({ block: "nearest" });
      card
        ?.querySelector<HTMLElement>("textarea, input")
        ?.focus({ preventScroll: true });
    });
  }
  return (
    <div className={s.editor}>
      <div className={s.toolbar}>
        <strong>Article body</strong>
        {["Blocks", "Split", "Markdown"].map((x) => (
          <button
            key={x}
            type="button"
            aria-pressed={mode === x}
            onClick={() => setMode(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <div className={s.panes} data-mode={mode}>
        {mode !== "Markdown" && (
          <div className={s.canvas} ref={canvas}>
            {dock &&
              createPortal(
                <div
                  className={s.palette}
                  role="group"
                  aria-label="Add a block"
                >
                  {(Object.keys(templates) as Kind[]).map((kind) => {
                    const Icon = icons[kind];
                    const label = kind === "Markdown" ? "Raw Markdown" : kind;
                    return (
                      <button
                        key={kind}
                        type="button"
                        aria-label={label}
                        onClick={() => insert(kind)}
                      >
                        <Icon aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>,
                dock,
              )}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={({ active, over }) => {
                if (over && active.id !== over.id)
                  commit(
                    arrayMove(
                      blocks,
                      blocks.findIndex((b) => b.id === active.id),
                      blocks.findIndex((b) => b.id === over.id),
                    ),
                    true,
                  );
              }}
            >
              <SortableContext
                items={blocks}
                strategy={verticalListSortingStrategy}
              >
                {blocks.map((block, i) => (
                  <Card
                    key={block.id}
                    block={block}
                    duplicate={() => insert(block.kind, i + 1, block.raw)}
                    insert={(kind) => insert(kind, i + 1)}
                    remove={() =>
                      commit(
                        blocks.filter((b) => b !== block),
                        true,
                      )
                    }
                  >
                    <Fields
                      block={block}
                      postId={postId}
                      upload={upload}
                      update={(raw) =>
                        commit(
                          blocks.map((b) => (b === block ? { ...b, raw } : b)),
                        )
                      }
                    />
                  </Card>
                ))}
              </SortableContext>
            </DndContext>
            <button
              type="button"
              className={s.append}
              onClick={() => insert("Paragraph")}
            >
              <Plus />
              Add paragraph
            </button>
          </div>
        )}
        {mode !== "Blocks" && (
          <div className={s.sourcePane}>
            <label className={s.file}>
              Insert image at cursor
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  const start = source.current?.selectionStart ?? body.length;
                  if (file)
                    upload(file, (src, alt) => {
                      const snippet =
                        "\n\n" + media("Image", alt, src) + "\n\n";
                      changeSource(
                        body.slice(0, start) + snippet + body.slice(start),
                      );
                      requestAnimationFrame(() => {
                        source.current?.focus();
                        source.current?.setSelectionRange(
                          start + snippet.length,
                          start + snippet.length,
                        );
                      });
                    });
                }}
              />
            </label>
            <textarea
              ref={source}
              className={s.source}
              aria-label="Live Markdown"
              placeholder="Write or paste Markdown…"
              spellCheck={false}
              value={body}
              onChange={(e) => changeSource(e.target.value)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
