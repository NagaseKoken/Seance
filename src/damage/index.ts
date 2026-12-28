import 'server-only';
import { cacheLife } from 'next/cache';
import { requestAsset } from '@/catalog/request';
import { REFRESH_HOURLY } from '@/refresh';
import { parseRules } from './data/parse-rules';
import type { Rules } from './model';

export async function getRules(): Promise<Rules> {
  'use cache';
  cacheLife(REFRESH_HOURLY);
  const [heroes, upgrades, abilities, weapons] = await Promise.all([
    requestAsset('heroes'),
    requestAsset('items/by-type/upgrade'),
    requestAsset('items/by-type/ability'),
    requestAsset('items/by-type/weapon'),
  ]);
  return parseRules({ heroes, upgrades, abilities, weapons });
}
