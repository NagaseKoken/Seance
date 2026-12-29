import 'server-only';
import { cacheLife } from 'next/cache';
import { getItems } from '@/catalog';
import type { Hero } from '@/catalog/schema';
import { REFRESH_HOURLY } from '@/refresh';
import { fetchAbilityOrders, fetchHeroGames, fetchItemBuys } from './api';
import { summarizeBuild, type HeroBuild } from './summarize';

export type { BuildItem, HeroBuild } from './summarize';

async function getHighRankBuys() {
  'use cache: remote';
  cacheLife(REFRESH_HOURLY);
  const [heroGames, itemBuys] = await Promise.all([fetchHeroGames(), fetchItemBuys()]);
  return { heroGames, itemBuys };
}

async function getAbilityOrders(heroId: number) {
  'use cache';
  cacheLife(REFRESH_HOURLY);
  return fetchAbilityOrders(heroId);
}

export async function getBuild(hero: Hero): Promise<HeroBuild> {
  const [items, { heroGames, itemBuys }, abilityOrders] = await Promise.all([
    getItems(),
    getHighRankBuys(),
    getAbilityOrders(hero.id),
  ]);
  return summarizeBuild({ heroId: hero.id, items, heroGames, itemBuys, abilityOrders });
}
