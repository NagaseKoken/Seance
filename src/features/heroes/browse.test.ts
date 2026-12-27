import { expect, test } from 'vitest';
import type { HeroStanding } from '@/stats/summarize';
import type { Tier } from '@/stats/tiers';
import { columnsFor, groupByTier, nextSort, searchHeroes, sortHeroes } from './browse';

const standing = (name: string, tier: Tier, winRate: number, pickRate: number): HeroStanding => ({
  hero: { id: winRate, slug: name.toLowerCase(), name, portrait: 'https://example.com/a.webp', lettering: 'https://example.com/n.svg' },
  tier,
  winRate,
  pickRate,
  betterAgainst: [],
  worseAgainst: [],
});

const drifter = standing('Drifter', 'S', 55, 30);
const lash = standing('Lash', 'S', 56, 40);
const krill = standing('Mo & Krill', 'B', 50, 45);
const abrams = standing('Abrams', 'C', 47, 20);
const all = [drifter, lash, krill, abrams];

const names = (standings: readonly HeroStanding[]) => standings.map(({ hero }) => hero.name);

test('finds heroes by part of their name, whatever the case, spaces or symbols', () => {
  expect(names(searchHeroes(all, ' LAS '))).toEqual(['Lash']);
  expect(names(searchHeroes(all, 'mo krill'))).toEqual(['Mo & Krill']);
  expect(searchHeroes(all, 'nobody')).toEqual([]);
  expect(searchHeroes(all, '  ')).toEqual(all);
});

test('puts the best numbers first, and turns around when the same column is picked again', () => {
  const byWins = nextSort({ column: 'name', direction: 'ascending' }, 'winRate');
  expect(names(sortHeroes(all, byWins))).toEqual(['Lash', 'Drifter', 'Mo & Krill', 'Abrams']);
  expect(names(sortHeroes(all, nextSort(byWins, 'winRate')))).toEqual(['Abrams', 'Mo & Krill', 'Drifter', 'Lash']);
  expect(names(sortHeroes(all, nextSort(byWins, 'pickRate')))).toEqual(['Mo & Krill', 'Lash', 'Drifter', 'Abrams']);
});

test('starts names at A and tiers at S, with the higher win rate first inside a tier', () => {
  const byWins = { column: 'winRate', direction: 'descending' } as const;
  expect(names(sortHeroes(all, nextSort(byWins, 'name')))).toEqual(['Abrams', 'Drifter', 'Lash', 'Mo & Krill']);
  const byTier = nextSort(byWins, 'tier');
  expect(names(sortHeroes(all, byTier))).toEqual(['Lash', 'Drifter', 'Mo & Krill', 'Abrams']);
  expect(names(sortHeroes(all, nextSort(byTier, 'tier')))).toEqual(['Abrams', 'Mo & Krill', 'Lash', 'Drifter']);
});

test('groups heroes from S to C and leaves out a tier with nobody in it', () => {
  expect(groupByTier(all).map(({ tier, standings }) => [tier, names(standings)])).toEqual([
    ['S', ['Lash', 'Drifter']],
    ['B', ['Mo & Krill']],
    ['C', ['Abrams']],
  ]);
});

test('fills one row, splits a big tier into even rows, and keeps a tiny tier from growing huge', () => {
  expect(columnsFor({ count: 12, fewest: 10, most: 15 })).toBe(12);
  expect(columnsFor({ count: 17, fewest: 8, most: 15 })).toBe(9);
  expect(columnsFor({ count: 1, fewest: 5, most: 9 })).toBe(5);
});

test('finds a hero with an & in the name when "and" is typed instead', () => {
  expect(names(searchHeroes(all, 'mo and krill'))).toEqual(['Mo & Krill']);
  expect(names(searchHeroes(all, 'Mo an'))).toEqual(['Mo & Krill']);
});

test('finds nobody for text that no name contains, in any alphabet', () => {
  expect(searchHeroes(all, 'лечение')).toEqual([]);
  expect(searchHeroes(all, '아브람스')).toEqual([]);
  expect(searchHeroes(all, '!!!')).toEqual([]);
});
