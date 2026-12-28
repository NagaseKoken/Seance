import { expect, test } from 'vitest';
import type { Gun, HeroRules } from '@/damage/model';
import { gunAlone, simulate } from '.';
import { ability, boost, cast, gun, hit, item, setup, shots, swing, press } from './samples';

const boonsOf = (perBoon: Partial<HeroRules['perBoon']>) => ({
  perBoon: { health: 0, melee: 0, spirit: 0, bulletResist: 0, spiritResist: 0, ...perBoon },
});
const withGun = (changes: Partial<Gun>) => ({ guns: [gun(changes)] as const });
const bodyDamage = (options: Parameters<typeof setup>[0]) => gunAlone(setup(options)).bodyDamage;

test('Vindicta does 53.4 damage per second at level 1', () => {
  const { bodyDamage: damage, shotsPerSecond } = gunAlone(setup({ shooter: withGun({ damage: 12.33, secondsBetweenShots: 0.231 }) }));
  expect(damage * shotsPerSecond).toBeCloseTo(53.4, 1);
});

test('Haze does 10.265 per bullet at level 36', () => {
  expect(bodyDamage({ shooter: withGun({ damage: 5.26, damagePerBoon: 0.143 }), me: { level: 36 } })).toBeCloseTo(10.265, 3);
});

test('Abrams does 43.47 with all nine pellets at level 11', () => {
  const shooter = withGun({ damage: 3.78, damagePerBoon: 0.105, pellets: 9, pelletsOnOneTarget: 9 });
  expect(bodyDamage({ shooter, me: { level: 11 } })).toBeCloseTo(43.47, 2);
});

test('Abrams reloads nine shells in 3.8775 seconds', () => {
  const shooter = withGun({ magazine: 9, secondsBetweenShots: 0, reloadSeconds: 0.3525, reloadsOneByOne: { firstDelay: 0.705 } });
  expect(simulate(setup({ shooter, target: { health: 100 }, steps: [shots(10)] })).kill?.seconds).toBeCloseTo(3.8775, 4);
});

test.each([
  { name: 'Seven', secondsBetweenShots: 0.2625, burst: { shots: 3, secondsBetween: 0.084 }, expected: 5.83 },
  { name: 'Paradox', secondsBetweenShots: 0.294, burst: { shots: 5, secondsBetween: 0.0735 }, expected: 7.56 },
  { name: 'Sinclair', secondsBetweenShots: 0.525, burst: { shots: 2, secondsBetween: 0.105 }, expected: 2.72 },
])('$name fires $expected shots a second', ({ secondsBetweenShots, burst, expected }) => {
  expect(gunAlone(setup({ shooter: withGun({ secondsBetweenShots, burst }) })).shotsPerSecond).toBeCloseTo(expected, 2);
});

test('Vindicta keeps 78.55% of a bullet at 1200 units', () => {
  const falloff = { startMetres: 787 / 39.37, endMetres: 2519.69 / 39.37, endShare: 0.1, stopsAtEnd: false };
  expect(gunAlone(setup({ shooter: withGun({ falloff }), distance: 1200 / 39.37 })).distanceShare).toBeCloseTo(0.7855, 4);
});

test('Kinetic Carbine does 74.235 fully charged', () => {
  const charged = hit({ factor: { kind: 'percentOfBullet', amount: { base: 1050 } } });
  const shooter = { ...withGun({ damage: 7.07 }), abilities: [ability(11), ability(12), ability(13, { hits: [charged] }), ability(14)] as const };
  expect(simulate(setup({ shooter, steps: [cast(2)] })).total).toBeCloseTo(74.235, 3);
});

test('Express Shot does 153.1 with Abrams', () => {
  const extra = { type: 'gun', trigger: 'bullet', cooldown: { base: 8 } } as const;
  const expressShot = item(1, {
    hits: [
      hit({ ...extra, id: 'bonus', label: 'Bonus', factor: { kind: 'percentOfBullet', amount: { base: 125 } }, times: { base: 2 }, usesBaseBullet: true }),
      hit({ ...extra, id: 'second', label: 'Second shot', factor: { kind: 'percentOfBullet', amount: { base: 100 } } }),
    ],
  });
  const shooter = withGun({ damage: 3.78, pellets: 9, pelletsOnOneTarget: 9 });
  expect(simulate(setup({ shooter, items: [expressShot], me: { items: [1] } })).total).toBeCloseTo(153.1, 1);
});

test('melee grows with level: Abrams 67.38 light at level 11 and 257.1 heavy at level 36', () => {
  const shooter = { lightMelee: 50, heavyMelee: 116, ...boonsOf({ melee: 1.738 }) };
  expect(simulate(setup({ shooter, me: { level: 11 }, steps: [swing('light')] })).total).toBeCloseTo(67.38, 2);
  expect(simulate(setup({ shooter, me: { level: 36 }, steps: [swing('heavy')] })).total).toBeCloseTo(257.1, 1);
});

test.each([
  { name: 'Flog with 20 spirit', base: 65, by: 0.85, spirit: 20, expected: 82 },
  { name: 'Assassinate with 100 spirit', base: 90, by: 0.93, spirit: 100, expected: 183 },
])('$name does $expected', ({ base, by, spirit, expected }) => {
  const nuke = hit({ flat: { base, scale: { with: 'spirit', by } } });
  const shooter = { abilities: [ability(11, { hits: [nuke] }), ability(12), ability(13), ability(14)] as const, ...boonsOf({ spirit }) };
  expect(simulate(setup({ shooter, me: { level: 2 }, steps: [cast(0)] })).total).toBeCloseTo(expected, 5);
});

test('Decay takes about 21% of current health', () => {
  const decay = item(1, {
    hits: [hit({ healthShare: { percent: { base: 1.95 }, of: 'current' }, overTime: { seconds: { base: 12 }, every: 1, isPerSecond: true }, cannotKill: true })],
  });
  expect(simulate(setup({ items: [decay], me: { items: [1] }, steps: [press(1)] })).total / 1000).toBeCloseTo(0.2105, 3);
});

test('40% and 20% resist against 25% and 20% shred leaves 12%', () => {
  const items = [
    item(1, { boosts: [boost('bulletResist', 40)] }),
    item(2, { boosts: [boost('bulletResist', 20)] }),
    item(3, { boosts: [boost('bulletResist', -25, { to: 'enemy' })] }),
    item(4, { boosts: [boost('bulletResist', -20, { to: 'enemy' })] }),
  ];
  const { total, rows } = simulate(setup({ items, me: { items: [3, 4] }, enemy: { items: [1, 2] } }));
  expect(total).toBeCloseTo(8.8, 6);
  expect(rows[0]?.resistPercent.bullet).toBeCloseTo(12, 6);
});

test('shred can at most double the damage', () => {
  const items = [item(1, { boosts: [boost('bulletResist', -150, { to: 'enemy' })] })];
  expect(simulate(setup({ items, me: { items: [1] } })).total).toBeCloseTo(20, 6);
});

test('fire rate adds up, slows diminish, and the total stops at half', () => {
  const items = [18, 20, -25, -28, -32].map((percent, index) => item(index + 1, { boosts: [boost('fireRate', percent)] }));
  const speedWith = (owned: readonly number[]) => gunAlone(setup({ items, me: { items: owned } })).shotsPerSecond / 2;
  expect(speedWith([1, 2, 3, 4])).toBeCloseTo(0.926, 3);
  expect(speedWith([3, 4, 5])).toBeCloseTo(0.667, 3);
});

test('20 bullets, 10 more, 15% and 4% make a magazine of 36', () => {
  const items = [item(1, { boosts: [boost('ammoFlat', 10), boost('ammo', 15)] }), item(2, { boosts: [boost('ammo', 4)] })];
  expect(simulate(setup({ shooter: withGun({ magazine: 20 }), items, me: { items: [1, 2] } })).me.magazine).toBe(36);
});

test('600 health with 20% and 100 more is 820', () => {
  const items = [item(1, { boosts: [boost('baseHealthPercent', 20), boost('health', 100)] })];
  expect(simulate(setup({ target: { health: 600 }, items, enemy: { items: [1] } })).maxHealth).toBe(820);
});
