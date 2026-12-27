import 'server-only';
import { cacheLife } from 'next/cache';
import { requestAsset } from '@/catalog/request';
import type { Hero, Stat } from '@/catalog/schema';
import { REFRESH_HOURLY } from '@/refresh';
import { parseAbilities } from './parse';

export interface Ability {
  id: number;
  name: string;
  icon: string;
  description: string;
  stats: readonly Stat[];
  upgrades: readonly string[];
  isUltimate: boolean;
}

async function getAbilitiesByHero(): Promise<Record<string, readonly Ability[]>> {
  'use cache';
  cacheLife(REFRESH_HOURLY);
  const [heroes, abilities] = await Promise.all([requestAsset('heroes'), requestAsset('items/by-type/ability')]);
  return parseAbilities({ heroes, abilities });
}

export async function getAbilities(hero: Hero): Promise<readonly Ability[]> {
  const abilities = (await getAbilitiesByHero())[hero.id];
  if (!abilities) throw new Error(`Deadlock API has no abilities for ${hero.name}`);
  return abilities;
}
