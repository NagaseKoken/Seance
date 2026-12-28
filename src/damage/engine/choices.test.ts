import { expect, test } from 'vitest';
import {
  countersOf,
  doubtsIn,
  gunAlone,
  hitSwitchesOf,
  keepItemKeys,
  rankHeroes,
  rankItems,
  secondsLimit,
  simulate,
  stepName,
  stepOptions,
  suggestAttack,
  switchesOf,
} from '.';
import { ability, boost, cast, gun, hit, item, setup, shots, press } from './samples';

const NO_UPGRADES = [0, 0, 0, 0] as const;
const nuke = hit({ flat: { base: 100 } });
const lingering = (seconds: number) => hit({ flat: { base: 10 }, overTime: { seconds: { base: seconds }, every: 0.5, isPerSecond: true } });

const abilities = [
  ability(11, { name: 'Bolt', hits: [nuke] }),
  ability(12, { name: 'Rage', boosts: [boost('gunDamage', 40, { trigger: 'switch', when: 'while enraged' })] }),
  ability(13, { name: 'Walk' }),
  ability(14, { name: 'Storm', hits: [lingering(12)] }),
] as const;

test('suggests damage first, then boosts, the gun, and the ultimate last', () => {
  const { rules } = setup({ shooter: { abilities, guns: [gun({ magazine: 30 })] } });
  expect(suggestAttack({ rules, hero: 'shooter', upgrades: NO_UPGRADES })).toEqual([
    cast(0),
    cast(1),
    shots(12, 3),
    { kind: 'ability', ability: 3, times: 1, seconds: 4 },
  ]);
});

test('offers every step that can matter, with its name', () => {
  const items = [item(1, { name: 'Bomb', hits: [nuke] }), item(2, { name: 'Boots' })];
  const { rules, me } = setup({ shooter: { abilities, guns: [gun(), gun({ label: 'Alt fire' })] }, items, me: { items: [1, 2] } });
  expect(stepOptions({ rules, loadout: me }).map(({ name }) => name)).toEqual([
    'Gun',
    'Alt fire',
    'Bolt',
    'Rage',
    'Storm',
    'Light melee',
    'Heavy melee',
    'Bomb',
  ]);
  expect(stepName({ rules, hero: 'shooter', step: press(1) })).toBe('Bomb');
});

test('seconds can be set only for damage that lasts', () => {
  const { rules, me } = setup({ shooter: { abilities } });
  expect(secondsLimit({ rules, loadout: me, step: cast(0) })).toBeNull();
  expect(secondsLimit({ rules, loadout: me, step: cast(3) })).toBe(12);
  expect(secondsLimit({ rules, loadout: me, step: shots(1) })).toBeNull();
});

test('shows a switch for an ability once it is part of the attack', () => {
  const { rules, me } = setup({ shooter: { abilities } });
  const switchesWith = (steps: Parameters<typeof switchesOf>[0]['steps'], loadout = me) =>
    switchesOf({ rules, loadout, role: 'attacking', steps }).map(({ name, when, isOn }) => ({ name, when, isOn }));
  expect(switchesWith([shots(1)])).toEqual([]);
  expect(switchesWith([cast(1)])).toEqual([{ name: 'Rage', when: 'While enraged', isOn: true }]);
});

test('a switch key turns its own bonus off', () => {
  const start = setup({ shooter: { abilities }, steps: [cast(1), shots(1)] });
  const [rage] = switchesOf({ rules: start.rules, loadout: start.me, role: 'attacking', steps: start.steps });
  const me = { ...start.me, switches: { [rage?.key ?? '']: false } };
  expect(simulate(start).total).toBeCloseTo(14);
  expect(simulate({ ...start, me }).total).toBeCloseTo(10);
});

test('the enemy side shows protection, not the damage it could do', () => {
  const items = [
    item(1, { name: 'Wall', boosts: [boost('bulletResist', 30, { trigger: 'switch', when: 'while standing' })] }),
    item(2, { name: 'Sword', boosts: [boost('gunDamage', 30, { trigger: 'switch', when: 'after a dash' })] }),
  ];
  const { rules, enemy } = setup({ items, enemy: { items: [1, 2] } });
  expect(switchesOf({ rules, loadout: enemy, role: 'defending', steps: [] }).map(({ name }) => name)).toEqual(['Wall']);
});

test('offers a switch for each conditional hit of an ability, and it works', () => {
  const crit = hit({ id: 'crit', label: 'Crit', flat: { base: 20 }, when: 'headshot', isOnByDefault: false });
  const start = setup({ shooter: { abilities: [ability(11, { hits: [nuke, crit] }), abilities[1], abilities[2], abilities[3]] }, steps: [cast(0)] });
  const [row] = simulate(start).rows;
  const switches = row ? hitSwitchesOf({ setup: start, row }) : [];
  expect(switches).toMatchObject([{ name: 'Crit', when: 'Headshot', isOn: false }]);
  const me = { ...start.me, switches: Object.fromEntries(switches.map(({ key }) => [key, true])) };
  expect(simulate({ ...start, me }).total).toBe(120);
});

test('counters show what they give now, and hide from the enemy what only helps attacks', () => {
  const items = [
    item(1, { name: 'Rage', counters: [{ id: 'kills', label: 'Kills', max: { base: 8 }, start: 0, gives: { stat: 'gunDamage', amount: { base: 7 }, to: 'self' } }] }),
  ];
  const { rules, me } = setup({ items, me: { items: [1] } });
  const [kills] = countersOf({ rules, loadout: me, role: 'attacking' });
  const loadout = { ...me, counts: { [kills?.key ?? '']: 3 } };
  expect(countersOf({ rules, loadout, role: 'attacking' })).toMatchObject([
    { label: 'Kills', count: 3, max: 8, gives: { stat: 'gunDamage', amount: 21 }, usedBy: 'Rage' },
  ]);
  expect(countersOf({ rules, loadout, role: 'defending' })).toEqual([]);
});

test('a hero change can drop ability choices and keep item choices', () => {
  const items = [item(1, { counters: [{ id: 'kills', label: 'Kills', max: null, start: 0 }] })];
  const shooter = { abilities: [ability(11, { counters: [{ id: 'souls', label: 'Souls', max: null, start: 0 }] }), abilities[1], abilities[2], abilities[3]] as const };
  const { rules, me } = setup({ items, shooter, me: { items: [1] } });
  const keys = countersOf({ rules, loadout: me, role: 'attacking' }).map(({ key, label }) => [key, label] as const);
  expect(Object.values(keepItemKeys(Object.fromEntries(keys)))).toEqual(['Kills']);
});

const shop = [
  item(1, { name: 'Barrel', boosts: [boost('gunDamage', 100)] }),
  item(2, { name: 'Bomb', hits: [nuke] }),
  item(3, { name: 'Armour', boosts: [boost('health', 200)] }),
  item(4, { name: 'Boots' }),
];

test('ranks items by the damage they add, using the ones you have to press', () => {
  const ranked = rankItems({ setup: setup({ items: shop, me: { items: [4] }, steps: [shots(2)] }), side: 'me', slot: 1 });
  expect(ranked.map(({ item: { name }, gain }) => [name, gain])).toEqual([['Bomb', 100], ['Barrel', 20], ['Armour', 0]]);
});

test('ranking a replacement takes the old item and its use out of the attack', () => {
  const ranked = rankItems({ setup: setup({ items: shop, me: { items: [2] }, steps: [shots(2), press(2)] }), side: 'me', slot: 0 });
  expect(ranked.map(({ item: { name }, gain }) => [name, gain])).toEqual([['Barrel', -80], ['Armour', -100], ['Boots', -100]]);
});

test('ranks enemy items by the health they save, also when the enemy dies', () => {
  const ranked = rankItems({ setup: setup({ items: shop, target: { health: 15 }, steps: [shots(3)] }), side: 'enemy', slot: 0 });
  expect(ranked[0]).toMatchObject({ item: { name: 'Armour' }, gain: 200 });
});

test('ranks heroes by the share of their health the attack takes', () => {
  const armour = shop.filter(({ name }) => name === 'Armour');
  const fight = setup({ items: armour, target: { health: 500 }, enemy: { items: [3] }, steps: [shots(10)] });
  const outcomes = (keepsItems: boolean) => rankHeroes({ setup: fight, keepsItems }).map(({ hero: { name }, fight: { healthLeft } }) => [name, healthLeft]);
  expect(outcomes(true)).toEqual([['Target', 600], ['Shooter', 1100]]);
  expect(outcomes(false)).toEqual([['Target', 400], ['Shooter', 900]]);
});

test('the gun alone uses the headshots of the planned attack to find the time to kill', () => {
  const alone = gunAlone(setup({ target: { health: 100 }, steps: [cast(0), shots(4, 2)] }));
  expect(alone).toMatchObject({ bodyDamage: 10, headDamage: 15, shotsPerSecond: 2, distanceShare: 1, kill: { bullets: 8, seconds: 3.5 } });
  expect(gunAlone(setup({ shooter: { guns: [gun({ damage: 0.1, headshotMultiplier: null })] } }))).toMatchObject({ headDamage: null, kill: null });
});

test('names the rules in use that are not certain', () => {
  const items = [item(1, { name: 'New', trust: 'automatic' }), item(2, { name: 'Moved', trust: 'changed' }), item(3, { name: 'Odd', trust: 'unsure' }), item(4, { trust: 'unsure' })];
  const shooter = { abilities: [ability(11, { name: 'Vague', trust: 'unsure' }), abilities[1], abilities[2], abilities[3]] as const };
  expect(doubtsIn(setup({ items, shooter, me: { items: [1, 2, 3] }, steps: [cast(0), cast(0)] }))).toEqual({
    unsure: ['Vague', 'Odd'],
    automatic: ['New', 'Moved'],
  });
});

test('names uncertain rules of the enemy and of passives, but only when they count', () => {
  const always = { trust: 'unsure', isPassive: true } as const;
  const protects = boost('bulletResist', 10, { isOnByDefault: { attacking: true, defending: true } });
  const shooter = {
    abilities: [ability(11, { ...always, name: 'Rage', boosts: [boost('gunDamage', 5)] }), ability(12, { ...always, name: 'Jump' }), abilities[2], abilities[3]] as const,
  };
  const target = {
    abilities: [ability(21, { ...always, name: 'Skin', boosts: [protects] }), ability(22, { ...always, name: 'Blast', hits: [nuke] }), abilities[2], abilities[3]] as const,
  };
  const items = [item(1, { name: 'New armour', trust: 'automatic' })];
  expect(doubtsIn(setup({ items, shooter, target, enemy: { items: [1] } }))).toEqual({ unsure: ['Rage', 'Skin'], automatic: ['New armour'] });
});
