import { birthdayId } from "./birthday";
import { isRating, isText, type Answer, type Definition } from "./model";

export type AnalyticsRow = {
  id: number;
  received_at: string;
  rating: number | null;
  answers: Answer[] | null;
  message: string;
};

function values(id: string, row: AnalyticsRow): Record<string, unknown> {
  if (row.answers?.length)
    return Object.fromEntries(row.answers.map(a => [a.id, a.value]));
  if (id === birthdayId) {
    try {
      const data = JSON.parse(row.message);
      if (data?.q1) return { ...data, q3: data.q3 ?? row.rating };
    } catch {
      // Older responses only have a rating and a plain message.
    }
    return { q3: row.rating };
  }
  return { rating: row.rating, message: row.message };
}

export function summarize(id: string, form: Definition, rows: AnalyticsRow[]) {
  const updated = Date.now();
  const data = rows.map(row => values(id, row));
  const questions = form.blocks.filter(b => b.type !== "Section").map(block => {
    const rating = isRating(block.type);
    const labels = rating ? ["5","4","3","2","1"] : block.options?.map(o => o.label) ?? [];
    const counts = new Map(labels.map(label => [label, 0]));
    let answered = 0;
    let total = 0;
    for (const answers of data) {
      const raw = answers[block.id];
      if (raw == null || !String(raw).trim()) continue;
      if (rating && !/^[1-5](\/5)?$/.test(String(raw))) continue;
      answered++;
      if (isText(block.type)) continue;
      for (const value of new Set(Array.isArray(raw) ? raw : [raw])) {
        const label = rating ? String(value)[0] : String(value);
        if (rating) total += Number(label);
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    const bars = Array.from(counts, ([label,count]) => {
      const option = block.options?.find(option => option.label === label);
      return { label, count, image: option?.image, alt: option?.alt };
    });
    if (!rating) bars.sort((a,b) => b.count - a.count);
    return { id: block.id, title: block.title, type: block.type, answered, bars,
      average: rating && answered ? total / answered : null };
  });
  const recent = rows.filter(row => Date.parse(row.received_at) >= updated - 86400000).length;
  return { updated, recent, count: rows.length, questions };
}
