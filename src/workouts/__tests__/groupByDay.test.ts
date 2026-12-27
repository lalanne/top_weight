// Spec 005, criterion 1: sections by local day, newest first.
import { dayTitle, groupByDay } from '../groupByDay';

const NOW = new Date(2026, 11, 27, 18, 0);
const at = (id: string, date: Date) => ({ id, date });

describe('dayTitle', () => {
  it('says Today, Yesterday, or a medium date', () => {
    expect(dayTitle(new Date(2026, 11, 27, 0, 1), NOW)).toBe('Today');
    expect(dayTitle(new Date(2026, 11, 26, 23, 59), NOW)).toBe('Yesterday');
    expect(dayTitle(new Date(2026, 11, 21, 9), NOW)).toBe('Dec 21, 2026');
  });

  it('handles Yesterday across a month and year boundary', () => {
    const jan1 = new Date(2027, 0, 1, 8);
    expect(dayTitle(new Date(2026, 11, 31, 22), jan1)).toBe('Yesterday');
  });
});

describe('groupByDay', () => {
  it('makes one section per day, newest day and newest row first', () => {
    const sections = groupByDay(
      [
        at('old', new Date(2026, 11, 21, 9)),
        at('today-early', new Date(2026, 11, 27, 7)),
        at('yesterday', new Date(2026, 11, 26, 20)),
        at('today-late', new Date(2026, 11, 27, 17)),
      ],
      NOW,
    );
    expect(sections.map((s) => s.title)).toEqual(['Today', 'Yesterday', 'Dec 21, 2026']);
    expect(sections.map((s) => s.data.map((w) => w.id))).toEqual([
      ['today-late', 'today-early'],
      ['yesterday'],
      ['old'],
    ]);
    expect(new Set(sections.map((s) => s.key)).size).toBe(3);
  });

  it('is empty for no workouts', () => {
    expect(groupByDay([], NOW)).toEqual([]);
  });
});
