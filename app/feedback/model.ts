export const kinds = [
  "Section",
  "Reactions",
  "Stars",
  "Single choice",
  "Multiple choice",
  "Picture choice",
  "Short answer",
  "Paragraph",
] as const;
export type Kind = (typeof kinds)[number];
export type Option = {
  id: string;
  label: string;
  image?: string;
  alt?: string;
};
export type Block = {
  id: string;
  type: Kind;
  title: string;
  help?: string;
  required?: boolean;
  options?: Option[];
  limit?: number;
  placeholder?: string;
  when?: { question: string; option: string };
};
export type Draft = {
  title: string;
  intro: string;
  time: string;
  source: string;
};
export type Definition = Omit<Draft, "source"> & { blocks: Block[] };
export type Saved = {
  id: string;
  revision: number;
  published: boolean;
  draft: Draft;
};
export type Answer = {
  id: string;
  label: string;
  value: string | string[] | null;
};
export const isChoice = (type: Kind) => type.endsWith("choice");
export const isText = (type: Kind) =>
  type === "Short answer" || type === "Paragraph";
export const isRating = (type: Kind) =>
  type === "Stars" || type === "Reactions";
export const validId = (id: unknown): id is string =>
  typeof id === "string" &&
  /^(example|birthday-2027|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/.test(
    id,
  );
export const imageUrl = (id: string, key: string) =>
  "/admin/feedback-image?form=" + id + "&key=" + key;
export const builtIn = (key: string) => /^sample-(9-[0-3]|10-[0-2])$/.test(key);
const validKey = (id: unknown) =>
  typeof id === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(id);
const text = (value: unknown, max: number) =>
  typeof value === "string" && value.length <= max && !value.includes("\0");
const optional = (value: unknown, max: number) =>
  value === undefined || text(value, max);

export function serialize(blocks: Block[]) {
  return blocks
    .map((block) =>
      block.type === "Section"
        ? "## " +
          block.title +
          " <!-- " +
          block.id +
          " -->" +
          (block.help ? "\n" + block.help : "")
        : "```feedback\n" + JSON.stringify(block, null, 2) + "\n```",
    )
    .join("\n\n");
}

function shape(block: Block) {
  if (
    !block ||
    !validKey(block.id) ||
    !kinds.includes(block.type) ||
    !text(block.title, 300) ||
    !optional(block.help, 2000) ||
    !optional(block.placeholder, 300) ||
    (block.required !== undefined && typeof block.required !== "boolean")
  )
    return false;
  if (
    block.when !== undefined &&
    (!block.when ||
      !validKey(block.when.question) ||
      !validKey(block.when.option))
  )
    return false;
  if (
    isText(block.type) &&
    (!Number.isInteger(block.limit) ||
      !block.limit ||
      block.limit < 1 ||
      block.limit > 5000)
  )
    return false;
  if (!isChoice(block.type)) return block.options === undefined;
  return (
    Array.isArray(block.options) &&
    block.options.length <= 50 &&
    block.options.every(
      (option) =>
        option &&
        validKey(option.id) &&
        text(option.label, 300) &&
        optional(option.alt, 300) &&
        (option.image === undefined ||
          (block.type === "Picture choice" &&
            typeof option.image === "string" &&
            (builtIn(option.image) ||
              /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(
                option.image,
              )))),
    )
  );
}

export function parse(source: string): Block[] {
  if (!text(source, 200000))
    throw Error("Use at most 200,000 characters of Markdown.");
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  const blocks: Block[] = [];
  const ids = new Set<string>();
  let i = 0;
  while (i < lines.length) {
    const line = lines[i++].trim();
    if (!line) continue;
    const at = "Line " + i + ": ";
    let block: Block;
    if (line.startsWith("## ")) {
      const heading = line.match(/^## (.*?) <!-- ([\w-]+) -->$/);
      if (!heading)
        throw Error(at + "Use ## Section title <!-- section-id -->");
      const start = i;
      while (i < lines.length && !/^(## |\x60\x60\x60)/.test(lines[i])) i++;
      block = {
        type: "Section",
        id: heading[2],
        title: heading[1],
        help: lines.slice(start, i).join("\n").trim(),
      };
    } else {
      if (line !== "```feedback")
        throw Error(at + "Expected a section or fenced feedback question.");
      const end = lines.indexOf("```", i);
      if (end === -1)
        throw Error(at + "Close the feedback block with three backticks.");
      try {
        block = JSON.parse(lines.slice(i, end).join("\n"));
      } catch {
        throw Error(at + "Check the JSON in this question.");
      }
      if (block?.type === "Section")
        throw Error(at + "Use a Markdown heading for sections.");
      i = end + 1;
    }
    if (!shape(block))
      throw Error(
        at + "Check the question type, IDs, options and text limits.",
      );
    if (blocks.length >= 100) throw Error("Use at most 100 blocks.");
    for (const key of [block.id, ...(block.options ?? []).map((o) => o.id)]) {
      if (ids.has(key)) throw Error(at + "Duplicate ID " + key);
      ids.add(key);
    }
    blocks.push(block);
  }
  return blocks;
}

export function definition(draft: Draft): Definition {
  if (
    !draft ||
    !text(draft.title, 160) ||
    !text(draft.intro, 2000) ||
    !text(draft.time, 80)
  )
    throw Error("Check the form details.");
  return {
    title: draft.title,
    intro: draft.intro,
    time: draft.time,
    blocks: parse(draft.source),
  };
}

export function problem(form: Definition) {
  if (!form.title.trim()) return "Enter a form title in Details.";
  if (!form.blocks.some((b) => b.type !== "Section"))
    return "Add at least one question.";
  const earlier = new Map<string, Block>();
  for (const [index, b] of form.blocks.entries()) {
    const prefix = "Block " + (index + 1) + " · ";
    if (!b.title.trim()) return prefix + "Enter a title or prompt.";
    if (
      b.when &&
      !earlier
        .get(b.when.question)
        ?.options?.some((o) => o.id === b.when?.option)
    )
      return (
        prefix +
        "Choose an option from an earlier question or remove the condition."
      );
    if (b.options) {
      const labels = new Set(
        b.options.map((o) => o.label.trim().toLowerCase()),
      );
      if (labels.has("") || labels.size < 2 || labels.size !== b.options.length)
        return prefix + "Enter at least two distinct options.";
      if (
        b.type === "Picture choice" &&
        b.options.some((o) => !o.image || !o.alt?.trim())
      )
        return prefix + "Add an image and description for every option.";
    }
    earlier.set(b.id, b);
  }
}

export function visibleBlocks(blocks: Block[], values: Map<string, string[]>) {
  const visible = new Set<string>();
  return blocks.filter((block) => {
    const rule = block.when;
    if (
      rule &&
      (!visible.has(rule.question) ||
        !values.get(rule.question)?.includes(rule.option))
    )
      return false;
    visible.add(block.id);
    return true;
  });
}

export function readAnswers(form: Definition, data: FormData) {
  const values = new Map<string, string[]>();
  for (const b of form.blocks) {
    const entries = data.getAll("field-" + b.id);
    if (entries.some((v) => typeof v !== "string"))
      throw Error("Invalid field value.");
    values.set(b.id, entries as string[]);
  }
  const answers: Answer[] = [];
  let rating: number | null = null;
  for (const b of visibleBlocks(form.blocks, values)) {
    if (b.type === "Section") continue;
    const entries = values.get(b.id)!;
    const first = entries[0]?.trim() || "";
    const multiple = b.type === "Multiple choice";
    if (
      (!multiple && entries.length > 1) ||
      new Set(entries).size !== entries.length
    )
      throw Error("Check the answers to “" + b.title + "”.");
    if (b.required && !first) throw Error("Please answer “" + b.title + "”.");
    let value: Answer["value"] = first || null;
    if (b.options) {
      const labels = entries.map((id) => {
        const option = b.options?.find((o) => o.id === id);
        if (!option) throw Error("Invalid option for “" + b.title + "”.");
        return option.label;
      });
      value = labels.length ? (multiple ? labels : labels[0]) : null;
    } else if (isRating(b.type) && first) {
      if (!/^[1-5]$/.test(first)) throw Error("Choose a rating from 1 to 5.");
      rating ??= Number(first);
      value = first + "/5";
    } else if (b.limit && first.length > b.limit)
      throw Error("Shorten your answer to “" + b.title + "”.");
    answers.push({ id: b.id, label: b.title, value });
  }
  return { answers, rating };
}
