import { expect, test } from 'vitest';
import { firstFight } from './first-fight';
import { readFight, writeFight } from './fight-address';
import type { SavedFight } from './fight-state';
import { CAST_ITEM, PLAIN_ITEM, testRules as rules } from './test-rules';

const usual = firstFight(rules);
const chosen: SavedFight = {
  me: {
    hero: 'haze',
    level: 7,
    items: [CAST_ITEM, PLAIN_ITEM],
    upgrades: [0, 1, 2, 3],
    switches: { 'item:5000:when:while 1.5 & above': true, 'ability:301:hit:x': false },
    counts: { 'ability:304:count:kills': 12 },
  },
  enemy: { hero: 'vindicta', level: 36, items: [], upgrades: [0, 0, 0, 0], switches: {}, counts: {} },
  steps: [
    { kind: 'gun', gun: 0, bullets: 30, headshots: 0 },
    { kind: 'ability', ability: 2, times: 2, seconds: 3.5 },
    { kind: 'ability', ability: 0, times: 1, seconds: null },
    { kind: 'melee', swing: 'heavy', times: 3 },
    { kind: 'item', item: CAST_ITEM, times: 1 },
  ],
  distance: 41,
};

test('keeps the address clean until something is changed', () => {
  expect(writeFight({ rules, fight: usual })).toBe('');
  expect(readFight({ rules, search: '' })).toEqual(usual);
});

test('brings back the whole fight from the address', () => {
  expect(readFight({ rules, search: writeFight({ rules, fight: chosen }) })).toEqual(chosen);
});

test('an attack without steps stays empty', () => {
  const empty = { ...chosen, steps: [] };
  expect(readFight({ rules, search: writeFight({ rules, fight: empty }) }).steps).toEqual([]);
});

test('falls back to the first fight for parts it cannot read', () => {
  const read = readFight({ rules, search: '?me=haze.99.12.zzz&enemy=nobody.3&metres=-4&n=broken&steps=g-0-0-0_a-9-1_x' });
  expect(read.me).toMatchObject({ hero: 'haze', level: usual.me.level, upgrades: usual.me.upgrades, items: [], counts: {} });
  expect(read.enemy).toEqual(usual.enemy);
  expect(read.steps).toEqual([]);
  expect(read.distance).toBe(usual.distance);
});

test('ignores items that left the game and hits with items that are not owned', () => {
  const read = readFight({ rules, search: '?me=haze.7.0000&steps=i-4mo-1_m-light-2' });
  expect(read.steps).toEqual([{ kind: 'melee', swing: 'light', times: 2 }]);
});
