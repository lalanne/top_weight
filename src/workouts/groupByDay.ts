// Spec 005: History's sections, one per local calendar day.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export function dayTitle(date: Date, now: Date): string {
  const day = startOfDay(date);
  const today = startOfDay(now);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (day.getTime() === today.getTime()) return 'Today';
  if (day.getTime() === yesterday.getTime()) return 'Yesterday';
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export type DaySection<T> = { key: string; title: string; data: T[] };

export function groupByDay<T extends { date: Date }>(items: T[], now: Date): DaySection<T>[] {
  const sorted = [...items].sort((a, b) => b.date.getTime() - a.date.getTime());
  const sections: DaySection<T>[] = [];
  for (const item of sorted) {
    const key = dayKey(item.date);
    const last = sections[sections.length - 1];
    if (last?.key === key) last.data.push(item);
    else sections.push({ key, title: dayTitle(item.date, now), data: [item] });
  }
  return sections;
}
