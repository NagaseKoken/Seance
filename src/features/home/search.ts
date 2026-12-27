import type { Hero, Item } from '@/catalog/schema';

export type HeroEntry = Pick<Hero, 'slug' | 'name' | 'portrait'> & { winRate: number | null };
export type ItemEntry = Pick<Item, 'slug' | 'name' | 'icon' | 'price'>;

const MOST_SHOWN = 3;

const searchable = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]/gu, '');

export function findByName<Entry extends { name: string }>(entries: readonly Entry[], query: string): Entry[] {
  const wanted = searchable(query);
  if (wanted === '') return [];
  const matches = entries.filter(({ name }) => searchable(name).includes(wanted));
  const { first = [], later = [] } = Object.groupBy(matches, ({ name }) =>
    searchable(name).startsWith(wanted) ? 'first' : 'later',
  );
  return [...first, ...later].slice(0, MOST_SHOWN);
}
