import { useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Copy,
  GripVertical,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  ChevronDown,
  type LucideIcon,
  Heading,
  Smile,
  Star,
  CircleDot,
  ListChecks,
  ImagePlus,
  TextCursorInput,
  AlignLeft,
} from "lucide-react";
import {
  type Block,
  type Kind,
  type Option,
  isChoice,
  isText,
} from "../feedback/model";
import { OptionImage } from "../feedback/BirthdayForm";
import s from "./feedbackEditor.module.css";
import tools from "./blocks.module.css";

export const icons: Record<Kind, LucideIcon> = {
  Section: Heading,
  Reactions: Smile,
  Stars: Star,
  "Single choice": CircleDot,
  "Multiple choice": ListChecks,
  "Picture choice": ImagePlus,
  "Short answer": TextCursorInput,
  Paragraph: AlignLeft,
};
const uid = () => crypto.randomUUID();
const option = (): Option => ({ id: uid(), label: "" });
export function newBlock(type: Kind): Block {
  const block: Block = { id: uid(), type, title: "" };
  if (isChoice(type)) block.options = [option(), option()];
  if (isText(type)) block.limit = type === "Paragraph" ? 1000 : 120;
  return block;
}

function groupLength(blocks: Block[], index: number) {
  if (blocks[index].type !== "Section") return 1;
  const end = blocks.findIndex((b, i) => i > index && b.type === "Section");
  return (end < 0 ? blocks.length : end) - index;
}

function duplicate(group: Block[]) {
  const keys = new Map<string, string>();
  return group.map((b) => {
    const id = uid();
    keys.set(b.id, id);
    const copy = { ...b, id };
    if (b.options)
      copy.options = b.options.map((o) => {
        const key = uid();
        keys.set(o.id, key);
        return { ...o, id: key };
      });
    if (b.when && keys.has(b.when.question))
      copy.when = {
        question: keys.get(b.when.question)!,
        option: keys.get(b.when.option) ?? b.when.option,
      };
    return copy;
  });
}

type Upload = (file: File, done: (image: string) => void) => void;
type Props = {
  id: string;
  blocks: Block[];
  change: (blocks: Block[]) => void;
  upload: Upload;
};

function Options({
  id,
  block,
  patch,
  upload,
}: {
  id: string;
  block: Block;
  patch: (changes: Partial<Block>) => void;
  upload: Upload;
}) {
  const options = block.options!;
  const update = (index: number, values: Partial<Option>) =>
    patch({
      options: options.map((o, i) => (index === i ? { ...o, ...values } : o)),
    });
  return (
    <div className={s.options}>
      {options.map((o, i) => (
        <div key={o.id}>
          <div className={s.row}>
            <input
              aria-label={"Option " + (i + 1)}
              value={o.label}
              placeholder={"Option " + (i + 1)}
              maxLength={300}
              onChange={(e) => update(i, { label: e.target.value })}
            />
            <button
              aria-label="Move option up"
              disabled={!i}
              onClick={() => patch({ options: arrayMove(options, i, i - 1) })}
            >
              <ArrowUp />
            </button>
            <button
              aria-label="Move option down"
              disabled={i === options.length - 1}
              onClick={() => patch({ options: arrayMove(options, i, i + 1) })}
            >
              <ArrowDown />
            </button>
            <button
              aria-label="Remove option"
              onClick={() =>
                patch({ options: options.filter((item) => item !== o) })
              }
            >
              <Trash2 />
            </button>
          </div>
          {block.type === "Picture choice" && (
            <div className={s.image}>
              <OptionImage id={id} option={o} />
              <label>
                {o.image ? "Replace image" : "Upload image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) upload(file, (image) => update(i, { image }));
                  }}
                />
              </label>
              {o.image && (
                <button onClick={() => update(i, { image: undefined })}>
                  Remove image
                </button>
              )}
              <input
                aria-label="Image description"
                placeholder="Image description"
                value={o.alt ?? ""}
                onChange={(e) => update(i, { alt: e.target.value })}
              />
            </div>
          )}
        </div>
      ))}
      <button onClick={() => patch({ options: [...options, option()] })}>
        <Plus />
        Add option
      </button>
    </div>
  );
}

function Card({
  id,
  blocks,
  index,
  change,
  upload,
}: Props & { index: number }) {
  const b = blocks[index];
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: b.id });
  const patch = (values: Partial<Block>) =>
    change(blocks.map((item) => (item === b ? { ...b, ...values } : item)));
  const Icon = icons[b.type];
  const earlier = blocks.slice(0, index).filter((item) => item.options?.length);
  const count = groupLength(blocks, index);
  const [expanded, toggle] = useState(!!(b.help || b.when || b.placeholder));
  const rule = b.when;
  const ruleValue = rule ? rule.question + "/" + rule.option : "";
  const broken =
    rule &&
    !earlier.some(
      (q) =>
        q.id === rule.question && q.options?.some((o) => o.id === rule.option),
    );
  return (
    <section
      id={"block-" + b.id}
      ref={setNodeRef}
      className={tools.card}
      data-section={b.type === "Section"}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <div className={tools.actions}>
        <button
          {...attributes}
          {...listeners}
          className={tools.handle}
          aria-label={"Move " + b.type}
        >
          <GripVertical />
        </button>
        <Icon />
        <span>{b.type}</span>
        {b.type !== "Section" && (
          <label>
            <input
              type="checkbox"
              checked={!!b.required}
              onChange={(e) => patch({ required: e.target.checked })}
            />{" "}
            Required
          </label>
        )}
        <button
          aria-label="Duplicate block"
          title="Duplicate"
          onClick={() => {
            const copy = duplicate(blocks.slice(index, index + count));
            change([
              ...blocks.slice(0, index + count),
              ...copy,
              ...blocks.slice(index + count),
            ]);
          }}
        >
          <Copy />
        </button>
        <button
          aria-label="Remove block"
          title="Remove"
          onClick={() => {
            if (
              count === 1 ||
              confirm("Remove this section and its questions?")
            )
              change([
                ...blocks.slice(0, index),
                ...blocks.slice(index + count),
              ]);
          }}
        >
          <Trash2 />
        </button>
      </div>
      <input
        className={s.prompt}
        value={b.title}
        maxLength={300}
        placeholder={b.type === "Section" ? "Section heading" : "Question"}
        aria-label={b.type === "Section" ? "Section heading" : "Question"}
        onChange={(e) => patch({ title: e.target.value })}
      />
      {b.options && <Options id={id} block={b} patch={patch} upload={upload} />}
      <button
        className={s.more}
        aria-expanded={expanded}
        onClick={() => toggle(!expanded)}
      >
        <ChevronDown />
        {b.type === "Section" ? "Instructions" : "Question settings"}
      </button>
      {expanded && (
        <div className={s.settings}>
          <label>
            {b.type === "Section" ? "Instructions" : "Help text"}
            <textarea
              rows={2}
              maxLength={2000}
              value={b.help ?? ""}
              onChange={(e) => patch({ help: e.target.value })}
            />
          </label>
          {isText(b.type) && (
            <>
              <label>
                Placeholder
                <input
                  value={b.placeholder ?? ""}
                  onChange={(e) => patch({ placeholder: e.target.value })}
                />
              </label>
              <label>
                Character limit
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={b.limit || ""}
                  onChange={(e) => patch({ limit: Number(e.target.value) })}
                />
              </label>
            </>
          )}
          {b.type !== "Section" && (earlier.length > 0 || rule) && (
            <label>
              Show this question
              <select
                value={ruleValue}
                onChange={(e) => {
                  const [question, option] = e.target.value.split("/");
                  patch({ when: question ? { question, option } : undefined });
                }}
              >
                <option value="">Always</option>
                {broken && (
                  <option value={ruleValue} disabled>
                    Missing earlier answer
                  </option>
                )}
                {earlier.map((q) =>
                  q.options?.map((o) => (
                    <option key={o.id} value={q.id + "/" + o.id}>
                      {q.title || "Untitled question"} →{" "}
                      {o.label || "Untitled option"}
                    </option>
                  )),
                )}
              </select>
            </label>
          )}
        </div>
      )}
      {broken && (
        <p role="alert">Choose an earlier answer in Question settings.</p>
      )}
    </section>
  );
}

export default function FeedbackBlocks(props: Props) {
  const { blocks, change } = props;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (!over || over.id === active.id) return;
        const from = blocks.findIndex((b) => b.id === active.id);
        const to = blocks.findIndex((b) => b.id === over.id);
        if (blocks[from].type !== "Section")
          return change(arrayMove(blocks, from, to));
        const length = groupLength(blocks, from);
        const target = blocks.findLastIndex(
          (b, i) => i <= to && b.type === "Section",
        );
        if (target === from || target < 0) return;
        const next = [...blocks];
        const group = next.splice(from, length);
        next.splice(
          target < from
            ? target
            : target + groupLength(blocks, target) - length,
          0,
          ...group,
        );
        change(next);
      }}
    >
      <SortableContext items={blocks} strategy={verticalListSortingStrategy}>
        <div className={tools.canvas}>
          {blocks.map((block, index) => (
            <Card {...props} key={block.id} index={index} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
