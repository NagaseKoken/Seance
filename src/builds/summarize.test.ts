import { expect, test } from 'vitest';
import type { Item } from '@/catalog/schema';
import { soulsFor, summarizeBuild, usualMaxOrder } from './summarize';

const HERO = 66;

const item = (id: number, changes: Partial<Item> = {}): Item => ({
  id,
  slug: `item-${id}`,
  name: `Item ${id}`,
  price: 800,
  kind: 'weapon',
  description: '',
  stats: [],
  buildsFrom: [],
  pressToUse: false,
  cooldownSeconds: null,
  icon: 'https://example.com/a.webp',
  ...changes,
});

const buys = (id: number, minute: number, matches: number, bucket = HERO) => ({
  item_id: id,
  bucket,
  matches,
  avg_buy_time_s: minute * 60,
});

const build = (changes: Partial<Parameters<typeof summarizeBuild>[0]> = {}) =>
  summarizeBuild({
    heroId: HERO,
    items: Array.from({ length: 20 }, (_, index) => item(index + 1)),
    heroGames: [
      { hero_id: 1, matches: 5000 },
      { hero_id: HERO, matches: 1000 },
    ],
    itemBuys: [],
    abilityOrders: [{ abilities: [7], matches: 1000 }],
    ...changes,
  });

const ids = (phase: readonly { item: Item }[]) => phase.map(({ item: { id } }) => id);

test('puts an item in the phase in which it is usually bought', () => {
  const { early, middle, late } = build({
    itemBuys: [buys(1, 0.5, 500), buys(2, 9.9, 400), buys(3, 10, 500), buys(4, 19.9, 400), buys(5, 20, 500), buys(6, 41, 400)],
  });
  expect(ids(early)).toEqual([1, 2]);
  expect(ids(middle)).toEqual([3, 4]);
  expect(ids(late)).toEqual([5, 6]);
});

test('shows the six items most players buy, the most bought first', () => {
  const { early } = build({
    itemBuys: [buys(1, 1, 100), buys(2, 2, 700), buys(3, 3, 300), buys(4, 4, 900), buys(5, 5, 200), buys(6, 6, 600), buys(7, 7, 400)],
  });
  expect(ids(early)).toEqual([4, 2, 6, 7, 3, 5]);
  expect(early[0]).toMatchObject({ buyRate: 90, boughtAtMinute: 4 });
});

test('leaves out items that are not in the shop and buys of other heroes', () => {
  const { early } = build({ itemBuys: [buys(999, 1, 990), buys(1, 1, 800, 1), buys(2, 1, 300)] });
  expect(ids(early)).toEqual([2]);
});

test('shows no build for a hero with too few games', () => {
  const shown = { itemBuys: [buys(1, 1, 90)], abilityOrders: [{ abilities: [7, 7, 7, 7], matches: 90 }] };
  expect(build({ ...shown, heroGames: [{ hero_id: HERO, matches: 99 }] })).toEqual({
    games: 99,
    early: [],
    middle: [],
    late: [],
    upgradeOrder: [],
  });
  expect(build({ ...shown, heroGames: [] }).games).toBe(0);
  expect(build({ ...shown, heroGames: [{ hero_id: HERO, matches: 100 }] })).toMatchObject({ upgradeOrder: [7] });
});

test('refuses to call the ability order unknown for a hero many people play', () => {
  expect(() => build({ abilityOrders: [] })).toThrow();
});

test('adds up many rare orders to find which ability is maxed first, second and third', () => {
  const [a, b, c, d] = [11, 22, 33, 44];
  expect(
    usualMaxOrder([
      { abilities: [a, b, c, d, b, b, b, c, c, c, a, a, a], matches: 30 },
      { abilities: [a, a, b, a, a, c, c, c, c, b, b, b], matches: 20 },
      { abilities: [b, a, c, a, a, a, d, c, c, c, b, b, b], matches: 25 },
    ]),
  ).toEqual([a, c, b]);
});

test('counts a game that ended early for the abilities it did max', () => {
  const [a, b] = [11, 22];
  expect(
    usualMaxOrder([
      { abilities: [a, a, a, a, b, b, b], matches: 10 },
      { abilities: [b, b, b, b, a, a, a, a], matches: 6 },
      { abilities: [a, b, a, b, b], matches: 50 },
    ]),
  ).toEqual([a]);
  expect(usualMaxOrder([])).toEqual([]);
});

test('does not count a part twice when the item built from it is also in the list', () => {
  const part = item(1, { price: 800 });
  const upgrade = item(2, { price: 1600, buildsFrom: [part.slug] });
  const top = item(3, { price: 6400, buildsFrom: [upgrade.slug] });
  const other = item(4, { price: 3200 });
  expect(soulsFor([part, other])).toBe(4000);
  expect(soulsFor([part, upgrade, other])).toBe(4800);
  expect(soulsFor([top, part, upgrade])).toBe(6400);
});
