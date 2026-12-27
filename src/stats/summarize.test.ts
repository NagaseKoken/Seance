import { expect, test } from 'vitest';
import type { Hero, Item } from '@/catalog/schema';
import { summarizeHeroes, summarizeItems } from './summarize';

const hero = (id: number): Hero => ({ id, slug: `hero-${id}`, name: `Hero ${id}`, portrait: 'https://example.com/a.webp', lettering: 'https://example.com/n.svg' });
const item = (id: number): Item => ({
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
});

test('ranks heroes by win rate and gives each one a tier', () => {
  const standings = summarizeHeroes({
    heroes: [hero(1), hero(2)],
    heroRows: [
      { hero_id: 1, wins: 440, matches: 1000 },
      { hero_id: 2, wins: 560, matches: 1000 },
    ],
    matchupRows: [],
  });
  expect(standings.map(({ hero: { id }, tier, winRate }) => ({ id, tier, winRate }))).toEqual([
    { id: 2, tier: 'S', winRate: 56 },
    { id: 1, tier: 'C', winRate: 44 },
  ]);
});

test('gives no tier to a hero with only a few games', () => {
  const heroRows = [
    { hero_id: 1, wins: 3, matches: 3 },
    { hero_id: 2, wins: 500, matches: 1000 },
  ];
  const standings = summarizeHeroes({ heroes: [hero(1), hero(2)], heroRows, matchupRows: [] });
  expect(standings.map(({ hero: { id } }) => id)).toEqual([2]);
});

test('counts how often a hero is picked per match, with twelve players in a match', () => {
  const [first] = summarizeHeroes({
    heroes: [hero(1)],
    heroRows: [
      { hero_id: 1, wins: 3000, matches: 6000 },
      { hero_id: 99, wins: 57000, matches: 114000 },
    ],
    matchupRows: [],
  });
  expect(first?.pickRate).toBe(60);
});

test('finds the matchups that stand out, not the enemies that everyone beats', () => {
  const heroes = Array.from({ length: 20 }, (_, index) => hero(index + 1));
  const strength = (id: number) => id - 10;
  const surprise = (id: number, enemyId: number) => {
    if (id !== 10) return 0;
    if (enemyId === 15) return 6;
    return enemyId === 5 ? -6 : 0;
  };
  const standing = summarizeHeroes({
    heroes,
    heroRows: [{ hero_id: 10, wins: 500, matches: 1000 }],
    matchupRows: heroes.flatMap(({ id }) =>
      heroes
        .filter((enemy) => enemy.id !== id)
        .map((enemy) => ({
          hero_id: id,
          enemy_hero_id: enemy.id,
          wins: 50 + strength(id) - strength(enemy.id) + surprise(id, enemy.id),
          matches_played: 100,
        })),
    ),
  })[0];
  expect(standing?.betterAgainst[0]?.hero.id).toBe(15);
  expect(standing?.worseAgainst[0]?.hero.id).toBe(5);
});

test('leaves out heroes and items the catalog does not know', () => {
  expect(
    summarizeHeroes({ heroes: [], heroRows: [{ hero_id: 1, wins: 1, matches: 2 }], matchupRows: [] }),
  ).toEqual([]);
  expect(
    summarizeItems({
      items: [item(1)],
      itemRows: [
        { item_id: 1, wins: 30, matches: 50 },
        { item_id: 2, wins: 1, matches: 2 },
      ],
      heroRows: [{ hero_id: 1, wins: 100, matches: 200 }],
    }),
  ).toEqual({ 'item-1': { winRate: 60, buyRate: 25 } });
});
