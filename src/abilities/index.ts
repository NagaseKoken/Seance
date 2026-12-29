import 'server-only';
import { cacheLife } from 'next/cache';
import { FEWEST_HEROES, requireAtLeast } from '@/catalog/parse';
import { requestAsset } from '@/catalog/request';
import type { Hero, Stat } from '@/catalog/schema';
import { REFRESH_HOURLY } from '@/refresh';
import { parseAbilities } from './parse';

export interface Upgrade {
  tier: number;
  text: string;
}

export interface Ability {
  id: number;
  name: string;
  icon: string;
  description: string;
  stats: readonly Stat[];
  upgrades: readonly Upgrade[];
  isUltimate: boolean;
}

async function getAbilitiesByHero(): Promise<Record<string, readonly Ability[]>> {
  'use cache: remote';
  cacheLife(REFRESH_HOURLY);
  const [heroes, abilities] = await Promise.all([requestAsset('heroes'), requestAsset('items/by-type/ability')]);
  const byHero = parseAbilities({ heroes, abilities });
  requireAtLeast({ fewest: FEWEST_HEROES, found: Object.keys(byHero), what: 'heroes with four abilities' });
  return byHero;
}

export const getAbilities = async (hero: Hero): Promise<readonly Ability[]> => (await getAbilitiesByHero())[hero.id] ?? [];
