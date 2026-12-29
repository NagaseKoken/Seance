import 'server-only';
import { cacheLife } from 'next/cache';
import { getHeroes, getItems } from '@/catalog';
import type { Hero } from '@/catalog/schema';
import { REFRESH_DAILY, REFRESH_HOURLY } from '@/refresh';
import { getMatchupRows } from '@/stats';
import { recentWindows, type Window } from '@/stats/window';
import { fetchGamesByBuyer, fetchGamesByEnemy, type ItemGames } from './api';
import { findCounters, type CounterItem } from './find-counters';

export type { CounterItem } from './find-counters';

const ENEMY_DAYS_PER_REQUEST = 1;
const BUYER_DAYS_PER_REQUEST = 7;

async function getGamesByEnemy(window: Window) {
  'use cache: remote';
  cacheLife(REFRESH_DAILY);
  return fetchGamesByEnemy(window);
}

async function getGamesByBuyer(window: Window) {
  'use cache: remote';
  cacheLife(REFRESH_DAILY);
  return fetchGamesByBuyer(window);
}

const collect = async (windows: readonly Window[], load: (window: Window) => Promise<ItemGames[]>): Promise<ItemGames[]> =>
  (await Promise.all(windows.map(load))).flat();

async function getCountersByHero(): Promise<ReadonlyMap<number, readonly CounterItem[]>> {
  'use cache: remote';
  cacheLife(REFRESH_HOURLY);
  const [heroes, items, matchups, againstEnemies, byBuyers] = await Promise.all([
    getHeroes(),
    getItems(),
    getMatchupRows(),
    collect(recentWindows({ daysEach: ENEMY_DAYS_PER_REQUEST }), getGamesByEnemy),
    collect(recentWindows({ daysEach: BUYER_DAYS_PER_REQUEST }), getGamesByBuyer),
  ]);
  return new Map(
    heroes.map(({ id }) => [id, findCounters({ enemyId: id, items, againstEnemies, byBuyers, matchups })]),
  );
}

export const getCounters = async (hero: Hero): Promise<readonly CounterItem[]> =>
  (await getCountersByHero()).get(hero.id) ?? [];
