import { toDate } from '../firestoreFns';

describe('toDate', () => {
  it('reads a Timestamp from either SDK', () => {
    expect(toDate({ toDate: () => new Date(5) })).toEqual(new Date(5));
  });

  it('passes a Date through (a value written as a Date and read back from a fake or cache)', () => {
    expect(toDate(new Date(7))).toEqual(new Date(7));
  });

  it('is null for a pending server timestamp or a non-date', () => {
    expect(toDate(null)).toBeNull();
    expect(toDate(undefined)).toBeNull();
    expect(toDate('2026-12-27')).toBeNull();
  });
});
