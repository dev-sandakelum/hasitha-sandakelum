export const categories = ["Study", "Work", "Personal", "Health"] as const;
export type Category = typeof categories[number];
export type Schedule = { date: string; start: string; end: string };
export type Task = Schedule & {
  id: string;
  title: string;
  category: Category;
  notes: string;
  status: "Pending" | "Completed";
};

export function iso(d: Date) {
  return [d.getFullYear().toString().padStart(4,"0"), ...[d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0"))].join("-");
}
export const local = (date:string)=> new Date(date+"T12:00");
export const pretty=(date:string,options:Intl.DateTimeFormatOptions={dateStyle:"medium"})=>
  date ? local(date).toLocaleDateString("en-US",options) : "Unscheduled";

export function validate(t:Task) {
  if(!t.title.trim()) return "Enter a task title.";
  if(!categories.includes(t.category)) return "Select a category.";
  if(!t.date && (t.start||t.end)) return "Choose a date or clear both times.";
  if(t.end && (!t.start || t.start>=t.end)) return "Choose a start time earlier than the end time.";
}

