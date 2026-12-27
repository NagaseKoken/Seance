import { expect, test } from 'vitest';
import type { Item } from '@/catalog/schema';
import { buyRateWidth, scaleFor, winRateBar } from './bars';
import { nextSorting, sortingBy, sortItems, type Sorting } from './sorting';

const item = (name: string, price: Item['price']): Item => ({
  id: 1,
  slug: name.toLowerCase(),
  name,
  price,
  kind: 'weapon',
  description: '',
  stats: [],
  buildsFrom: [],
  pressToUse: false,
  cooldownSeconds: null,
  icon: 'https://example.com/a.webp',
});

const items = [item('Grit', 800), item('Unused', 1600), item('Leech', 6400), item('Decay', 3200)];
const rates = {
  grit: { winRate: 48, buyRate: 40 },
  leech: { winRate: 60, buyRate: 5 },
  decay: { winRate: 40, buyRate: 10 },
};
const order = (sorting: Sorting) => sortItems({ items, rates, sorting }).map(({ name }) => name);

test('starts names and prices from the lowest and rates from the highest', () => {
  expect(order(sortingBy('name'))).toEqual(['Decay', 'Grit', 'Leech', 'Unused']);
  expect(order(sortingBy('price'))).toEqual(['Grit', 'Unused', 'Decay', 'Leech']);
  expect(order(sortingBy('winRate'))).toEqual(['Leech', 'Grit', 'Decay', 'Unused']);
  expect(order(sortingBy('buyRate'))).toEqual(['Grit', 'Decay', 'Leech', 'Unused']);
});

test('keeps items with no rates last in both directions', () => {
  expect(order({ column: 'winRate', direction: 'ascending' })).toEqual(['Decay', 'Grit', 'Leech', 'Unused']);
});

test('choosing the same column again turns the order around', () => {
  const byPrice = nextSorting({ current: sortingBy('winRate'), column: 'price' });
  expect(byPrice).toEqual({ column: 'price', direction: 'ascending' });
  expect(nextSorting({ current: byPrice, column: 'price' })).toEqual({ column: 'price', direction: 'descending' });
});

test('stretches the bars from the lowest to the highest rate, with win rates starting at 50%', () => {
  const scale = scaleFor(rates);
  expect(winRateBar({ winRate: 60, scale })).toEqual({ side: 'above', left: 50, width: 50 });
  expect(winRateBar({ winRate: 40, scale })).toEqual({ side: 'below', left: 0, width: 50 });
  expect(buyRateWidth({ buyRate: 10, scale })).toBe(25);
});

test('draws empty bars when there are no rates at all', () => {
  const scale = scaleFor({});
  expect(winRateBar({ winRate: 50, scale }).width).toBe(0);
  expect(buyRateWidth({ buyRate: 0, scale })).toBe(0);
});
