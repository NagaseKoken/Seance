import type { Hero, Item } from '@/catalog/schema';
import { matchName } from '@/components/search-name';

export type HeroEntry = Pick<Hero, 'slug' | 'name' | 'portrait'> & { winRate: number | null };
export type ItemEntry = Pick<Item, 'slug' | 'name' | 'icon' | 'price'>;

const MOST_SHOWN = 3;

export function findByName<Entry extends { name: string }>(entries: readonly Entry[], query: string): Entry[] {
  const { start = [], inside = [] } = Object.groupBy(
    entries,
    ({ name }) => matchName({ name, query }) ?? 'none',
  );
  return [...start, ...inside].slice(0, MOST_SHOWN);
}
