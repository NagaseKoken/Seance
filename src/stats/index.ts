import 'server-only';
import { cacheLife } from 'next/cache';
import { REFRESH_HOURLY } from '@/refresh';
import { getHeroes, getItems } from '@/catalog';
import { fetchHeroRows, fetchItemRows, fetchMatchupRows, type MatchupRow } from './api';
import { summarizeHeroes, summarizeItems, type HeroStanding, type ItemRate } from './summarize';

export async function getMatchupRows(): Promise<MatchupRow[]> {
  'use cache: remote';
  cacheLife(REFRESH_HOURLY);
  return fetchMatchupRows();
}

export async function getHeroStandings(): Promise<HeroStanding[]> {
  'use cache: remote';
  cacheLife(REFRESH_HOURLY);
  const [heroes, heroRows, matchupRows] = await Promise.all([getHeroes(), fetchHeroRows(), getMatchupRows()]);
  return summarizeHeroes({ heroes, heroRows, matchupRows });
}

export async function getItemRates(): Promise<Record<string, ItemRate>> {
  'use cache: remote';
  cacheLife(REFRESH_HOURLY);
  const [items, heroRows, itemRows] = await Promise.all([getItems(), fetchHeroRows(), fetchItemRows()]);
  return summarizeItems({ items, itemRows, heroRows });
}
