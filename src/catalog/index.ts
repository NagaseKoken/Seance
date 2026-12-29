import 'server-only';
import { cacheLife } from 'next/cache';
import { REFRESH_HOURLY } from '@/refresh';
import { parseHeroes, parseItems } from './parse';
import { requestAsset } from './request';
import type { Hero, Item } from './schema';

export async function getItems(): Promise<readonly Item[]> {
  'use cache: remote';
  cacheLife(REFRESH_HOURLY);
  return parseItems(await requestAsset('items/by-type/upgrade'));
}

export async function getHeroes(): Promise<readonly Hero[]> {
  'use cache: remote';
  cacheLife(REFRESH_HOURLY);
  return parseHeroes(await requestAsset('heroes'));
}

export const findItem = async (slug: string): Promise<Item | undefined> =>
  (await getItems()).find((item) => item.slug === slug);

export const findHero = async (slug: string): Promise<Hero | undefined> =>
  (await getHeroes()).find((hero) => hero.slug === slug);

export const partsOf = async (item: Item): Promise<Item[]> =>
  (await getItems()).filter((other) => item.buildsFrom.includes(other.slug));

export const upgradesOf = async (item: Item): Promise<Item[]> =>
  (await getItems()).filter((other) => other.buildsFrom.includes(item.slug));
