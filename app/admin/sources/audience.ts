import type {Notice} from "./model";

const ict = /\bb?ict(?:\d+)?\b|\binformation (?:and |& )?communication technology\b/i;
const women = /\b(?:female|women|girls|ladies)\b/i;
const men = /\b(?:male|men|boys)\b/i;

// July 1 at midnight in Sri Lanka. Stop at the final undergraduate level.
const promotions = [
  Date.parse("2027-07-01T00:00:00+05:30"),
  Date.parse("2028-07-01T00:00:00+05:30"),
];

export function batchLevel(now = Date.now()) {
  return 2 + promotions.filter(date => now >= date).length;
}

export function watchBatchLevel(refresh: () => void) {
  let timer: number;
  function schedule() {
    window.clearTimeout(timer);
    const now = Date.now();
    const next = promotions.find(date => date > now);
    if (next) timer = window.setTimeout(schedule, Math.min(next - now, 86400000));
    refresh();
  }
  schedule();
  window.addEventListener("focus", schedule);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("focus", schedule);
  };
}

// Only use addressing information. Other departments and cohorts can be
// mentioned incidentally in the summary or the linked filename.
export function isForBatch(notice: Notice, level: number) {
  const audience = notice.body.match(/^\s*\*\*For:\*\*\s*([^\r\n]+)/im)?.[1] ?? "";
  const title = notice.body.match(/^##\s+(.+)$/m)?.[1] ?? notice.title;
  const target = audience+" "+title;
  if (!ict.test(target) || (women.test(target) && !men.test(target))) return false;
  if (!ict.test(audience) && /\b(?:b?bst|b?et|biosystems technology|engineering technology)\b/i.test(audience)) return false;

  const years = [...target.matchAll(/\bTG[ /-]+(20\d{2})\b/gi)];
  if (years.length) return years.some(m=>m[1]==="2024");
  const batches = [...target.matchAll(/\b(?:batch\s*[-#:]?\s*(\d+)|(\d+)(?:st|nd|rd|th)?\s+batch(?:es)?)\b/gi)];
  if (batches.length) return batches.some(m=>Number(m[1]??m[2])===9);

  const levels = [...target.matchAll(/\blevels?\s*([1-4]|iv|iii|ii|i)\b((?:\s*(?:,\s*(?:and\s+)?|and\s+|&\s*)(?:[1-4]|iv|iii|ii|i)\b)*)/gi)];
  const roman = ["", "I", "II", "III", "IV"];
  return !levels.length || levels.some(match =>
    match[0].toUpperCase().split(/\W+/).some(token => token === String(level) || token === roman[level])
  );
}
