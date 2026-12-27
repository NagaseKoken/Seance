import type { Item, Kind, Price } from '@/catalog/schema';

export interface Filters {
  query: string;
  kind: Kind | null;
  price: Price | null;
}

export const pricesOf = (items: readonly Item[]): Price[] =>
  [...new Set(items.map((item) => item.price))].toSorted((a, b) => a - b);

export const NO_FILTERS: Filters = { query: '', kind: null, price: null };

const LOOKALIKES = new Map([
  ['heal', /health(y|ier)?/g],
  ['slow', /slowly/g],
]);

const toWords = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/['’\p{Mark}]/gu, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim();

function matchesWord({ item, word }: { item: Item; word: string }): boolean {
  const lookalike = LOOKALIKES.get(word);
  const searchable = (text: string) => (lookalike ? toWords(text).replace(lookalike, '') : toWords(text));
  const labels = item.stats.map((stat) => stat.label);
  const effect = searchable([item.description, ...labels].join(' '));
  return searchable(item.name).includes(word) || ` ${effect}`.includes(` ${word}`);
}

export function filterItems({ items, filters }: { items: readonly Item[]; filters: Filters }): Item[] {
  const words = toWords(filters.query).split(' ').filter(Boolean);
  if (words.length === 0 && filters.query.trim() !== '') return [];
  return items.filter(
    (item) =>
      (filters.kind === null || item.kind === filters.kind) &&
      (filters.price === null || item.price === filters.price) &&
      words.every((word) => matchesWord({ item, word })),
  );
}
