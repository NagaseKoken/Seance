import 'server-only';
import { cacheLife } from 'next/cache';
import { REFRESH_HOURLY } from '@/refresh';
import { getHeroes } from '@/catalog';
import { fetchLeaderboard } from './api';
import type { Region } from './regions';
import { selectTopPlayers, type TopPlayer } from './select';

export type { TopPlayer };

export async function getTopPlayers(): Promise<Record<Region, readonly TopPlayer[]>> {
  'use cache';
  cacheLife(REFRESH_HOURLY);
  const heroes = await getHeroes();
  const topOf = async (region: Region) => selectTopPlayers({ entries: await fetchLeaderboard(region), heroes });
  const [Europe, NAmerica, Asia] = await Promise.all([topOf('Europe'), topOf('NAmerica'), topOf('Asia')]);
  return { Europe, NAmerica, Asia };
}
