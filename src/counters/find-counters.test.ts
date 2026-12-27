import { expect, test } from 'vitest';
import type { Item } from '@/catalog/schema';
import { findCounters } from './find-counters';

const ENEMY = 1;
const OTHER_ENEMY = 2;
const GUNNER = 3;
const CASTER = 4;
const MANY = 1_000_000;

const item = ({ id, price = 1600 }: { id: number; price?: number }): Item => ({
  id,
  slug: `item-${id}`,
  name: `Item ${id}`,
  price,
  kind: 'vitality',
  description: '',
  stats: [],
  buildsFrom: [],
  pressToUse: false,
  cooldownSeconds: null,
  icon: 'https://example.com/a.webp',
});

const games = ({ itemId, heroId, winRate, matches = MANY }: { itemId: number; heroId: number; winRate: number; matches?: number }) => ({
  item_id: itemId,
  bucket: heroId,
  wins: Math.round((winRate / 100) * matches),
  matches,
});

const matchup = ({ heroId, enemyId, winRate }: { heroId: number; enemyId: number; winRate: number }) => ({
  hero_id: heroId,
  enemy_hero_id: enemyId,
  wins: winRate * 10_000,
  matches_played: MANY,
});

const evenMatchups = [GUNNER, CASTER].flatMap((heroId) =>
  [ENEMY, OTHER_ENEMY].map((enemyId) => matchup({ heroId, enemyId, winRate: 50 })),
);

const armor = item({ id: 10 });
const plain = [item({ id: 11 }), item({ id: 12 }), item({ id: 13 })];
const items = [armor, ...plain];

const usuallyEven = items.flatMap(({ id }) =>
  [GUNNER, CASTER].map((heroId) => games({ itemId: id, heroId, winRate: 50 })),
);
const plainAgainst = (winRate: number) => plain.map(({ id }) => games({ itemId: id, heroId: ENEMY, winRate }));

const summary = (options: Partial<Parameters<typeof findCounters>[0]>) =>
  findCounters({ enemyId: ENEMY, items, againstEnemies: [], byBuyers: usuallyEven, matchups: evenMatchups, ...options }).map(
    ({ item: { id }, extraWins }) => ({ id, extraWins: Number(extraWins.toFixed(1)) }),
  );

test('finds the item that wins more often against this hero than it usually does', () => {
  const againstEnemies = [games({ itemId: armor.id, heroId: ENEMY, winRate: 54 }), ...plainAgainst(50)];
  expect(summary({ againstEnemies })).toEqual([{ id: armor.id, extraWins: 3 }]);
});

test('ignores a big difference that a few games can produce by chance', () => {
  const againstEnemies = [games({ itemId: armor.id, heroId: ENEMY, winRate: 56, matches: 400 }), ...plainAgainst(50)];
  expect(summary({ againstEnemies })).toEqual([]);
});

test('ignores a certain difference that is too small to matter', () => {
  const againstEnemies = [
    games({ itemId: armor.id, heroId: ENEMY, winRate: 50.3, matches: 100 * MANY }),
    ...plainAgainst(50),
  ];
  expect(summary({ againstEnemies })).toEqual([]);
});

test('does not list items only because everyone beats a weak hero', () => {
  const againstEnemies = [games({ itemId: armor.id, heroId: ENEMY, winRate: 58 }), ...plainAgainst(58)];
  expect(summary({ againstEnemies })).toEqual([]);
});

test('does not list an item only because it always wins a lot', () => {
  const byBuyers = [...usuallyEven.filter(({ item_id }) => item_id !== armor.id), games({ itemId: armor.id, heroId: GUNNER, winRate: 60 })];
  const againstEnemies = [games({ itemId: armor.id, heroId: ENEMY, winRate: 60 }), ...plainAgainst(50)];
  expect(summary({ byBuyers, againstEnemies })).toEqual([]);
});

test('does not list expensive items only because long games suit everyone against this hero', () => {
  const expensive = [20, 21, 22].map((id) => item({ id, price: 6400 }));
  const byBuyers = [...usuallyEven, ...expensive.map(({ id }) => games({ itemId: id, heroId: GUNNER, winRate: 50 }))];
  const againstEnemies = [
    ...expensive.map(({ id }) => games({ itemId: id, heroId: ENEMY, winRate: 54 })),
    ...plainAgainst(50),
  ];
  expect(summary({ items: [...items, ...expensive], byBuyers, againstEnemies })).toEqual([]);
});

test('does not credit an item for a win that belongs to the hero who buys it', () => {
  const byBuyers = [
    games({ itemId: armor.id, heroId: GUNNER, winRate: 50 }),
    ...plain.map(({ id }) => games({ itemId: id, heroId: CASTER, winRate: 50 })),
  ];
  const matchups = [
    matchup({ heroId: GUNNER, enemyId: ENEMY, winRate: 55 }),
    matchup({ heroId: GUNNER, enemyId: OTHER_ENEMY, winRate: 45 }),
    matchup({ heroId: CASTER, enemyId: ENEMY, winRate: 50 }),
    matchup({ heroId: CASTER, enemyId: OTHER_ENEMY, winRate: 50 }),
  ];
  const againstEnemies = [games({ itemId: armor.id, heroId: ENEMY, winRate: 55 }), ...plainAgainst(50)];
  expect(summary({ byBuyers, matchups, againstEnemies })).toEqual([]);
});

test('leaves out what the hero wins with the item, since a hero never faces itself', () => {
  const byBuyers = [...usuallyEven, games({ itemId: armor.id, heroId: ENEMY, winRate: 40 })];
  const matchups = [...evenMatchups, matchup({ heroId: ENEMY, enemyId: OTHER_ENEMY, winRate: 50 })];
  const againstEnemies = [games({ itemId: armor.id, heroId: ENEMY, winRate: 50 }), ...plainAgainst(50)];
  expect(summary({ byBuyers, matchups, againstEnemies })).toEqual([]);
});

test('adds up days, and shows the six strongest in order', () => {
  const strong = Array.from({ length: 8 }, (_, index) => item({ id: 30 + index }));
  const byBuyers = [...usuallyEven, ...strong.map(({ id }) => games({ itemId: id, heroId: GUNNER, winRate: 50 }))];
  const oneDay = [
    ...plain.map(({ id }) => games({ itemId: id, heroId: ENEMY, winRate: 50, matches: 100 * MANY })),
    ...strong.map(({ id }, index) => games({ itemId: id, heroId: ENEMY, winRate: 52 + index, matches: 10_000 })),
  ];
  const found = summary({ items: [...items, ...strong], byBuyers, againstEnemies: [oneDay, oneDay].flat() });
  expect(found.map(({ id }) => id)).toEqual([37, 36, 35, 34, 33, 32]);
});

test('has nothing to say about a hero without games', () => {
  expect(summary({ enemyId: 99 })).toEqual([]);
});
