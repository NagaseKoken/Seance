import { afterEach, expect, test, vi } from 'vitest';
import { fetchItemRows, fetchMatchupRows } from './api';

const answerWith = (...answers: readonly unknown[]) => {
  const remaining = [...answers];
  vi.stubGlobal('fetch', async () => Response.json(remaining.shift()));
};

afterEach(() => vi.unstubAllGlobals());

test('adds up the weeks', async () => {
  answerWith([{ item_id: 1, wins: 2, matches: 5 }], [{ item_id: 1, wins: 1, matches: 4 }]);
  expect(await fetchItemRows()).toEqual([{ item_id: 1, wins: 3, matches: 9 }]);
});

test('refuses the numbers when one of the weeks is empty', async () => {
  answerWith([{ item_id: 1, wins: 2, matches: 5 }], []);
  await expect(fetchItemRows()).rejects.toThrow();
});

test('leaves out matchups with too few games to judge', async () => {
  const played = (enemy: number, matches: number) => ({ hero_id: 1, enemy_hero_id: enemy, wins: matches / 2, matches_played: matches });
  answerWith([played(2, 800), played(3, 4)], [played(2, 800), played(3, 4)]);
  expect(await fetchMatchupRows()).toEqual([played(2, 1600)]);
});
