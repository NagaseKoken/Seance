import { expect, test } from 'vitest';
import { inWindow, mergeRows, recentWindows } from './window';

const DAY = 24 * 60 * 60;
const now = Date.UTC(2026, 0, 20, 15, 30);
const today = Date.UTC(2026, 0, 20) / 1000;

test('covers the last 14 full days without gaps or overlap', () => {
  const windows = recentWindows({ daysEach: 7, now });
  expect(windows).toEqual([
    { from: today - 7 * DAY, days: 7 },
    { from: today - 14 * DAY, days: 7 },
  ]);
  expect(recentWindows({ daysEach: 14, now })).toEqual([{ from: today - 14 * DAY, days: 14 }]);
  expect(recentWindows({ daysEach: 1, now })).toHaveLength(14);
});

test('shortens the oldest window when the days do not divide evenly', () => {
  const windows = recentWindows({ daysEach: 4, now });
  expect(windows.map(({ days }) => days)).toEqual([4, 4, 4, 2]);
  expect(inWindow(windows[3] ?? { from: 0, days: 0 })).toEqual({
    min_unix_timestamp: String(today - 14 * DAY),
    max_unix_timestamp: String(today - 12 * DAY),
  });
});

test('adds up rows that share a key', () => {
  const rows = [
    { id: 1, wins: 2 },
    { id: 2, wins: 5 },
    { id: 1, wins: 3 },
  ];
  expect(mergeRows(rows, ({ id }) => id, (a, b) => ({ id: a.id, wins: a.wins + b.wins }))).toEqual([
    { id: 1, wins: 5 },
    { id: 2, wins: 5 },
  ]);
});
