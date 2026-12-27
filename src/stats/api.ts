import { z } from 'zod';
import { limitTo } from './limit';
import { FEWEST_GAMES_TO_JUDGE, inWindow, mergeRows, recentWindows, STATS_DAYS, type Window } from './window';

const API = 'https://api.deadlock-api.com/v1/analytics';
const REQUESTS_AT_ONCE = 6;
const RETRY_AFTER_MS = [2_000, 5_000, 10_000] as const;

export const filledList = <T extends z.ZodType>(row: T) => z.array(row).min(1);

const heroRows = filledList(z.object({ hero_id: z.number(), wins: z.number(), matches: z.number() }));
const itemRows = filledList(z.object({ item_id: z.number(), wins: z.number(), matches: z.number() }));
const matchupRows = filledList(
  z.object({
    hero_id: z.number(),
    enemy_hero_id: z.number(),
    wins: z.number(),
    matches_played: z.number().positive(),
  }),
);

export type HeroRow = z.infer<typeof heroRows>[number];
export type ItemRow = z.infer<typeof itemRows>[number];
export type MatchupRow = z.infer<typeof matchupRows>[number];

const inTurn = limitTo(REQUESTS_AT_ONCE);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchAnswer(path: string, query: URLSearchParams): Promise<unknown> {
  const response = await fetch(`${API}/${path}?${query}`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Deadlock API ${path} answered ${response.status}`);
  return response.json();
}

async function fetchPatiently(path: string, query: URLSearchParams): Promise<unknown> {
  for (const pause of RETRY_AFTER_MS) {
    try {
      return await inTurn(() => fetchAnswer(path, query));
    } catch {
      await wait(pause);
    }
  }
  return inTurn(() => fetchAnswer(path, query));
}

export async function request<T>({
  path,
  schema,
  window,
  params = {},
}: {
  path: string;
  schema: z.ZodType<T>;
  window: Window;
  params?: Record<string, string>;
}): Promise<T> {
  return schema.parse(await fetchPatiently(path, new URLSearchParams({ ...inWindow(window), ...params })));
}

export async function requestRows<T>({
  daysEach = STATS_DAYS,
  ...options
}: {
  path: string;
  schema: z.ZodType<T[]>;
  params?: Record<string, string>;
  daysEach?: number;
}): Promise<T[]> {
  const windows = recentWindows({ daysEach });
  return (await Promise.all(windows.map((window) => request({ ...options, window })))).flat();
}

export const fetchHeroRows = () => requestRows({ path: 'hero-stats', schema: heroRows });

export const fetchItemRows = async () =>
  mergeRows(
    await requestRows({ path: 'item-stats', schema: itemRows, daysEach: 7 }),
    ({ item_id }) => item_id,
    (a, b) => ({ ...a, wins: a.wins + b.wins, matches: a.matches + b.matches }),
  );

export const fetchMatchupRows = async () =>
  mergeRows(
    await requestRows({
      path: 'hero-counter-stats',
      schema: matchupRows,
      params: { same_lane_filter: 'false' },
      daysEach: 7,
    }),
    ({ hero_id, enemy_hero_id }) => `${hero_id} ${enemy_hero_id}`,
    (a, b) => ({ ...a, wins: a.wins + b.wins, matches_played: a.matches_played + b.matches_played }),
  ).filter(({ matches_played }) => matches_played >= FEWEST_GAMES_TO_JUDGE);
