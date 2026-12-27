import type { Item } from '@/catalog/schema';
import type { ItemRate } from '@/stats/summarize';

export type ItemRates = Readonly<Record<string, ItemRate>>;
export type SortColumn = 'name' | 'price' | 'winRate' | 'buyRate';

export interface Sorting {
  column: SortColumn;
  direction: 'ascending' | 'descending';
}

const FIRST_DIRECTION = {
  name: 'ascending',
  price: 'ascending',
  winRate: 'descending',
  buyRate: 'descending',
} as const satisfies Record<SortColumn, Sorting['direction']>;

export const sortingBy = (column: SortColumn): Sorting => ({ column, direction: FIRST_DIRECTION[column] });

export function nextSorting({ current, column }: { current: Sorting; column: SortColumn }): Sorting {
  if (current.column !== column) return sortingBy(column);
  return { column, direction: current.direction === 'ascending' ? 'descending' : 'ascending' };
}

export function sortItems({
  items,
  rates,
  sorting,
}: {
  items: readonly Item[];
  rates: ItemRates;
  sorting: Sorting;
}): Item[] {
  const { column } = sorting;
  const sign = sorting.direction === 'ascending' ? 1 : -1;
  if (column === 'name') return items.toSorted((a, b) => sign * a.name.localeCompare(b.name, 'en'));
  if (column === 'price') return items.toSorted((a, b) => sign * (a.price - b.price));
  return items.toSorted((a, b) => {
    const first = rates[a.slug];
    const second = rates[b.slug];
    if (first && second) return sign * (first[column] - second[column]);
    return Number(first === undefined) - Number(second === undefined);
  });
}
