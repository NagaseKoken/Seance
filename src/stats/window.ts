export const STATS_DAYS = 14;

const DAY_SECONDS = 24 * 60 * 60;

export const FEWEST_GAMES_TO_JUDGE = 1000;

export interface Window {
  from: number;
  days: number;
}

export function recentWindows({ daysEach, now = Date.now() }: { daysEach: number; now?: number }): Window[] {
  const today = Math.floor(now / 1000 / DAY_SECONDS) * DAY_SECONDS;
  return Array.from({ length: Math.ceil(STATS_DAYS / daysEach) }, (_, index) => {
    const daysAgo = Math.min((index + 1) * daysEach, STATS_DAYS);
    return { from: today - daysAgo * DAY_SECONDS, days: daysAgo - index * daysEach };
  });
}

export const inWindow = ({ from, days }: Window) => ({
  min_unix_timestamp: String(from),
  max_unix_timestamp: String(from + days * DAY_SECONDS),
});

export const mergeRows = <T>(rows: readonly T[], keyOf: (row: T) => string | number, add: (a: T, b: T) => T): T[] =>
  [...Map.groupBy(rows, keyOf).values()].flatMap(([first, ...others]) => (first ? [others.reduce(add, first)] : []));
