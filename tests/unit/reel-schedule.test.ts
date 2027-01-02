import { describe, expect, it } from 'vitest';
import { dueEntries, parseSchedule } from '../../src/lib/reel/schedule';

const raw = (schedule: unknown) => JSON.stringify({ schedule });
const list = [
  { at: '2026-12-31T19:00', slug: 'second' },
  { at: '2026-12-31T12:00', slug: 'first' },
];

describe('reel schedule', () => {
  it('sorts entries by time', () => {
    expect(parseSchedule(raw(list)).map((entry) => entry.slug)).toEqual(['first', 'second']);
  });

  it('rejects a bad time and a repeated slug', () => {
    expect(() => parseSchedule(raw([{ at: 'noon', slug: 'a' }]))).toThrow(/noon/);
    expect(() => parseSchedule(raw([...list, { at: '2027-01-01T12:00', slug: 'first' }]))).toThrow(/twice/);
  });

  it('returns only unposted entries whose time has come', () => {
    const schedule = parseSchedule(raw(list));
    const slugs = (posted: Record<string, unknown>, now: string) =>
      dueEntries(schedule, posted, new Date(now)).map((entry) => entry.slug);
    expect(slugs({}, '2026-12-31T11:59')).toEqual([]);
    expect(slugs({}, '2026-12-31T12:00')).toEqual(['first']);
    expect(slugs({}, '2026-12-31T19:00')).toEqual(['first', 'second']);
    expect(slugs({ first: {} }, '2026-12-31T19:00')).toEqual(['second']);
  });

  it('does not post overnight', () => {
    const schedule = parseSchedule(raw(list));
    expect(dueEntries(schedule, {}, new Date('2027-01-01T03:00'))).toEqual([]);
  });
});
