import { expect, test } from 'vitest';
import { firstFight } from './first-fight';
import { reduce, startFrom, type Action, type Calculator } from './fight-state';
import { CAST_ITEM, OTHER_ITEM, PLAIN_ITEM, testRules as rules } from './test-rules';

const start = startFrom(firstFight(rules));
const play = (...actions: readonly Action[]): Calculator =>
  actions.reduce((state, action) => reduce({ rules, state, action }), start);
const kinds = ({ steps }: Calculator) => steps.map(({ step }) => step.kind);

test('starts with Vindicta against Abrams, without the items the game no longer has', () => {
  expect(start.me).toMatchObject({ hero: 'vindicta', level: 20, items: [PLAIN_ITEM, OTHER_ITEM] });
  expect(start.enemy).toMatchObject({ hero: 'abrams', items: [PLAIN_ITEM] });
  expect(kinds(start)).toEqual(['ability', 'ability', 'gun', 'ability', 'ability']);
});

test('starts with two other heroes when Vindicta and Abrams are gone', () => {
  const heroes = rules.heroes.filter(({ slug }) => slug === 'haze');
  const later = firstFight({ ...rules, heroes });
  expect(later.me.hero).toBe('haze');
  expect(later.enemy.hero).toBe('haze');
  expect(later.steps.length).toBeGreaterThan(0);
});

test('a new hero of mine gets a new attack from a distance that suits the gun', () => {
  const after = play({ type: 'chooseHero', side: 'me', hero: 'haze' });
  expect(after.me).toMatchObject({ hero: 'haze', items: start.me.items, level: 20 });
  expect(after.distance).toBe(18);
  expect(after.steps.every(({ key }) => key >= start.nextKey)).toBe(true);
});

test('a new enemy leaves the attack and the distance alone', () => {
  const after = play({ type: 'chooseHero', side: 'enemy', hero: 'haze' });
  expect(after.steps).toBe(start.steps);
  expect(after.distance).toBe(start.distance);
});

test('a new hero keeps the choices about items and forgets the ones about abilities', () => {
  const after = play(
    { type: 'setSwitch', side: 'enemy', key: 'item:5000:when:x', isOn: true },
    { type: 'setSwitch', side: 'enemy', key: 'ability:101:when:x', isOn: true },
    { type: 'setCount', side: 'enemy', key: 'ability:101:count:x', count: 3, max: null },
    { type: 'chooseHero', side: 'enemy', hero: 'haze' },
  );
  expect(after.enemy.switches).toEqual({ 'item:5000:when:x': true });
  expect(after.enemy.counts).toEqual({});
});

test('swaps the two sides', () => {
  const after = play({ type: 'openShop', side: 'me', slot: 0 }, { type: 'swapSides' });
  expect(after.me).toBe(start.enemy);
  expect(after.enemy).toBe(start.me);
  expect(after.shop).toBeNull();
});

test('pressing the highest upgrade again takes it away', () => {
  const press = { type: 'pressUpgrade', side: 'me', ability: 1, tier: 3 } as const;
  expect(play(press).me.upgrades).toEqual([1, 3, 2, 3]);
  expect(play(press, press).me.upgrades).toEqual([1, 2, 2, 3]);
});

test('levels, distance and counts stay inside their limits', () => {
  expect(play({ type: 'setLevel', side: 'me', level: 99 }).me.level).toBe(36);
  expect(play({ type: 'setDistance', metres: 0 }).distance).toBe(1);
  const counted = play({ type: 'setCount', side: 'me', key: 'k', count: 12, max: 10 });
  expect(counted.me.counts).toEqual({ k: 10 });
});

test('buying fills the next slot, and an item with its own hit joins the attack', () => {
  const after = play({ type: 'openShop', side: 'me', slot: 11 }, { type: 'buyItem', item: CAST_ITEM });
  expect(after.me.items).toEqual([PLAIN_ITEM, OTHER_ITEM, CAST_ITEM]);
  expect(after.shop).toMatchObject({ slot: 3 });
  expect(after.steps.at(-1)?.step).toMatchObject({ kind: 'item', item: CAST_ITEM });
  expect(reduce({ rules, state: after, action: { type: 'buyItem', item: CAST_ITEM } })).toBe(after);
});

test('an item that is replaced or removed also leaves the attack', () => {
  const bought = [{ type: 'openShop', side: 'me', slot: 0 }, { type: 'buyItem', item: CAST_ITEM }] as const;
  expect(play(...bought).me.items).toEqual([CAST_ITEM, OTHER_ITEM]);
  const removed = play(...bought, { type: 'openShop', side: 'me', slot: 0 }, { type: 'removeItem' });
  expect(removed.me.items).toEqual([OTHER_ITEM]);
  expect(kinds(removed)).not.toContain('item');
  const replaced = play(...bought, { type: 'openShop', side: 'me', slot: 0 }, { type: 'buyItem', item: PLAIN_ITEM });
  expect(replaced.me.items).toEqual([PLAIN_ITEM, OTHER_ITEM]);
  expect(kinds(replaced)).not.toContain('item');
});

test('steps can be added, moved, changed and removed', () => {
  const melee = { kind: 'melee', swing: 'light', times: 1 } as const;
  const added = play({ type: 'addStep', step: melee });
  const key = added.steps.at(-1)?.key ?? -1;
  expect(kinds(added).at(-1)).toBe('melee');
  const moved = reduce({ rules, state: added, action: { type: 'moveStepEarlier', key } });
  expect(kinds(moved).at(-2)).toBe('melee');
  const changed = reduce({ rules, state: moved, action: { type: 'changeStep', key, step: { ...melee, times: 4 } } });
  expect(changed.steps.find((entry) => entry.key === key)?.step).toMatchObject({ times: 4 });
  expect(kinds(reduce({ rules, state: changed, action: { type: 'removeStep', key } }))).toEqual(kinds(start));
});

test('the first step cannot move earlier', () => {
  const key = start.steps[0]?.key ?? -1;
  expect(play({ type: 'moveStepEarlier', key })).toBe(start);
});
