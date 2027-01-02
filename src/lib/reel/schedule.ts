export interface ScheduleEntry {
  /** Local time, `YYYY-MM-DDTHH:mm`. */
  at: string;
  slug: string;
}

/** Hours, local time, in which a scheduled Reel may be posted. Keeps a late catch-up from posting overnight. */
const FIRST_HOUR = 9;
const LAST_HOUR = 22;

export function parseSchedule(raw: string): ScheduleEntry[] {
  const { schedule } = JSON.parse(raw) as { schedule?: ScheduleEntry[] };
  if (!Array.isArray(schedule)) throw new Error('The Reel schedule has no "schedule" list');
  const seen = new Set<string>();
  for (const { at, slug } of schedule) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at ?? '') || Number.isNaN(Date.parse(at))) {
      throw new Error(`${slug}: "${at}" is not a YYYY-MM-DDTHH:mm time`);
    }
    if (!slug) throw new Error(`The entry at ${at} has no slug`);
    if (seen.has(slug)) throw new Error(`${slug} is scheduled twice`);
    seen.add(slug);
  }
  return [...schedule].sort((a, b) => a.at.localeCompare(b.at));
}

/** Unposted entries whose time has come, earliest first. Empty outside posting hours. */
export function dueEntries(
  schedule: ScheduleEntry[],
  posted: Record<string, unknown>,
  now: Date,
): ScheduleEntry[] {
  if (now.getHours() < FIRST_HOUR || now.getHours() >= LAST_HOUR) return [];
  return schedule.filter(({ at, slug }) => !posted[slug] && new Date(at) <= now);
}
