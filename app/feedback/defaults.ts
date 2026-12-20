import { birthdayId, questions, sections } from "./birthday";
import { forms } from "./forms";
import { type Block, type Definition, type Kind, isChoice } from "./model";

function birthdayBlocks() {
  const blocks: Block[] = [];
  questions.forEach(([title, options], index) => {
    const n = index + 1;
    const section = [1, 4, 11, 14].indexOf(n);
    if (section >= 0)
      blocks.push({
        type: "Section",
        title: sections[section],
        id: "section" + section,
      });
    const types: Record<number, Kind> = {
      3: "Stars",
      9: "Picture choice",
      10: "Picture choice",
      13: "Multiple choice",
      14: "Paragraph",
      15: "Short answer",
    };
    const type = types[n] ?? "Single choice";
    const block: Block = {
      id: "q" + n,
      type,
      title,
      required: n === 1 || n === 3,
    };
    if (isChoice(type))
      block.options = options.map((label, i) => ({
        id: "q" + n + "-" + i,
        label,
        ...(type === "Picture choice"
          ? { image: "sample-" + n + "-" + i, alt: label }
          : {}),
      }));
    if (n === 14)
      Object.assign(block, {
        limit: 500,
        placeholder: "Share one change or idea (optional)",
      });
    if (n === 15)
      Object.assign(block, {
        limit: 100,
        placeholder: "Leave blank to stay anonymous",
      });
    blocks.push(block);
    if (n === 12)
      blocks.push({
        type: "Short answer",
        title: "What should we correct?",
        limit: 500,
        id: "correction",
        when: { question: "q12", option: "q12-1" },
        placeholder: "Optional",
      });
  });
  return blocks;
}

export function original(id: string): Definition {
  if (id === birthdayId)
    return {
      title: "9th Batch Birthday Posts: Quick Feedback",
      intro:
        "We’ve been posting birthday wishes for the batch for a year. Help us make the 2027 posts better.",
      time: "1 minute",
      blocks: birthdayBlocks(),
    };
  const form = forms.find((entry) => entry.id === id);
  if (!form) throw Error("Missing form definition.");
  return {
    title: form.title,
    time: "Under a minute",
    intro:
      "What caught your eye? Tell me what worked well and what I could improve.",
    blocks: [
      { id: "rating", type: "Reactions", title: form.question, required: true },
      {
        id: "message",
        type: "Paragraph",
        title: form.prompt,
        required: true,
        limit: 2000,
        placeholder: "Share your thoughts…",
      },
    ],
  };
}
