import 'server-only';
import { cacheLife } from 'next/cache';
import { REFRESH_HOURLY } from '@/refresh';
import { getHeroes } from '@/catalog';
import { fetchItemNames, fetchPosts } from './api';
import { selectUpdates, type GameUpdate } from './select';

export type { GameUpdate };

export async function getUpdates(): Promise<readonly GameUpdate[]> {
  'use cache';
  cacheLife(REFRESH_HOURLY);
  const [posts, heroes, itemNames] = await Promise.all([fetchPosts(), getHeroes(), fetchItemNames()]);
  const updates = selectUpdates({ posts, heroes, itemNames, now: new Date() });
  if (updates.length === 0) throw new Error('Steam returned no update to show');
  return updates;
}
