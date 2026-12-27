import { expect, test } from 'vitest';
import type { Hero } from '@/catalog/schema';
import { parseLeaderboard } from './api';
import { selectTopPlayers } from './select';

const hero = (id: number, name: string): Hero => ({ id, slug: `hero-${id}`, name, portrait: 'https://example.com/hero.webp', lettering: 'https://example.com/n.svg' });
const heroes = [hero(13, 'Haze'), hero(10, 'Paradox')];
const entry = (rank: number | null, account_name: string | null, top_hero_ids: number[] = []) => ({
  rank,
  account_name,
  top_hero_ids,
  possible_account_ids: [1, 2],
});
const top = (...entries: unknown[]) => selectTopPlayers({ entries: parseLeaderboard({ entries }), heroes });

test('gives the five best places with the most played hero first', () => {
  const players = top(entry(2, 'sai', [13, 10]), entry(1, 'MikaelS', [10]), ...[6, 5, 4, 3].map((rank) => entry(rank, `p${rank}`)));
  expect(players.map(({ place, name, heroes: played }) => [place, name, ...played.map((each) => each.name)])).toEqual([
    [1, 'MikaelS', 'Paradox'],
    [2, 'sai', 'Haze', 'Paradox'],
    [3, 'p3'],
    [4, 'p4'],
    [5, 'p5'],
  ]);
});

test('keeps shared places and unusual names, and leaves out heroes it does not know', () => {
  expect(top(entry(1, '은신처에서 렘'), entry(2, '<b>🔥</b>', [999, 13]), entry(2, ' together '))).toEqual([
    { place: 1, name: '은신처에서 렘', heroes: [] },
    { place: 2, name: '<b>🔥</b>', heroes: [hero(13, 'Haze')] },
    { place: 2, name: 'together', heroes: [] },
  ]);
});

test('leaves out entries without a name or a place', () => {
  expect(top(entry(1, null), entry(null, 'nobody'), entry(3, '  '))).toEqual([]);
});

test('rejects an answer that is not a leaderboard', () => {
  expect(() => parseLeaderboard({ entries: [{ rank: 1 }] })).toThrow();
});
