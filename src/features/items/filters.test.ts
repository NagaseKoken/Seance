import { expect, test } from 'vitest';
import type { Item } from '@/catalog/schema';
import { filterItems, NO_FILTERS, pricesOf, type Filters } from './filters';

const item = (name: string, details: Partial<Item> = {}): Item => ({
  id: 1,
  slug: name.toLowerCase().replaceAll(' ', '-'),
  name,
  price: 800,
  kind: 'weapon',
  description: '',
  stats: [],
  buildsFrom: [],
  pressToUse: false,
  cooldownSeconds: null,
  icon: 'https://example.com/a.webp',
  ...details,
});

const found = (items: Item[], filters: Partial<Filters>) =>
  filterItems({ items, filters: { ...NO_FILTERS, ...filters } }).map(({ name }) => name);

test('finds an item by any part of its name, whatever the case or apostrophes', () => {
  const items = [item("Diviner's Kevlar"), item('Warp Stone')];
  expect(found(items, { query: 'DIVINERS kev' })).toEqual(["Diviner's Kevlar"]);
  expect(found(items, { query: 'tone' })).toEqual(['Warp Stone']);
});

test('finds an item by what it does and by its stats', () => {
  const items = [
    item('Lifestrike', { description: 'Melee hits heal you a lot.' }),
    item('Leech', { stats: [{ label: 'Bullet healing', value: '+30%' }] }),
    item('Grit', { description: 'Use it for a short shield.' }),
  ];
  expect(found(items, { query: 'heal' })).toEqual(['Lifestrike', 'Leech']);
  expect(found(items, { query: 'shield' })).toEqual(['Grit']);
});

test('does not take health for healing', () => {
  const items = [
    item('Extra Health', { description: 'More health.' }),
    item('Battle Vest', { description: 'Fire rate while you are healthy.' }),
    item('Sprint Boots', { stats: [{ label: 'Out of combat regen', value: '+2' }] }),
    item('Healbane'),
  ];
  expect(found(items, { query: 'heal' })).toEqual(['Healbane']);
  expect(found(items, { query: 'health' })).toEqual(['Extra Health', 'Battle Vest']);
});

test('does not take slowly for slowing', () => {
  const items = [
    item('Extra Regen', { description: 'You slowly heal all the time.' }),
    item('Cold Front', { description: 'A ring of ice that slows.' }),
  ];
  expect(found(items, { query: 'slow' })).toEqual(['Cold Front']);
});

test('needs every word, and the type and price together', () => {
  const items = [
    item('Spirit Shielding', { kind: 'vitality', price: 1600 }),
    item('Weapon Shielding', { kind: 'vitality', price: 1600 }),
    item('Spirit Strike', { kind: 'spirit' }),
  ];
  expect(found(items, { query: 'spirit shield' })).toEqual(['Spirit Shielding']);
  expect(found(items, { kind: 'vitality', price: 1600 })).toEqual(['Spirit Shielding', 'Weapon Shielding']);
  expect(found(items, { kind: 'spirit', price: 1600 })).toEqual([]);
});

test('offers each price the items have once, cheapest first', () => {
  expect(pricesOf([item('A', { price: 3200 }), item('B', { price: 900 }), item('C', { price: 3200 })])).toEqual([900, 3200]);
});

test('shows everything when the search is only spaces', () => {
  expect(found([item('Grit'), item('Leech')], { query: '   ' })).toEqual(['Grit', 'Leech']);
});

test('finds nothing for text that no item contains, in any alphabet', () => {
  const items = [item('Healbane'), item('Leech')];
  expect(found(items, { query: 'лечение' })).toEqual([]);
  expect(found(items, { query: 'heal лечение' })).toEqual([]);
  expect(found(items, { query: '!!!' })).toEqual([]);
});
