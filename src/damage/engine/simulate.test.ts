import { expect, test } from 'vitest';
import { simulate } from '.';
import { ability, boost, cast, gun, hit, item, setup, shots, swing, press } from './samples';

const totalOf = (options: Parameters<typeof setup>[0]) => simulate(setup(options)).total;
const rowTotals = (options: Parameters<typeof setup>[0]) => simulate(setup(options)).rows.map(({ total }) => total);
const withAbility = (changes: Parameters<typeof ability>[1]) => ({
  abilities: [ability(11, changes), ability(12), ability(13), ability(14)] as const,
});

test('headshots do more, and are spread over the bullets', () => {
  const { total, rows } = simulate(setup({ steps: [shots(4, 2)] }));
  expect(total).toBeCloseTo(2 * 10 + 2 * 15);
  expect(rows[0]?.parts).toEqual([
    { label: 'Bullets', type: 'gun', damage: 20, count: 2 },
    { label: 'Headshots', type: 'gun', damage: 30, count: 2 },
  ]);
});

test('some heroes take a smaller headshot bonus, and some guns have none', () => {
  expect(totalOf({ target: { headshotBonusTaken: 0.5 }, steps: [shots(1, 1)] })).toBeCloseTo(12.5);
  expect(totalOf({ shooter: { guns: [gun({ headshotMultiplier: null })] }, steps: [shots(1, 1)] })).toBeCloseTo(10);
});

test('bullets lose damage with distance', () => {
  expect(totalOf({ distance: 20 })).toBeCloseTo(10);
  expect(totalOf({ distance: 40 })).toBeCloseTo(5.5);
  expect(totalOf({ distance: 70 })).toBeCloseTo(1);
});

test('a gun that stops at its range does nothing beyond it', () => {
  const shooter = { guns: [gun({ falloff: { startMetres: 20, endMetres: 60, endShare: 0.5, stopsAtEnd: true } })] as const };
  expect(totalOf({ shooter, distance: 60 })).toBeCloseTo(5);
  expect(totalOf({ shooter, distance: 61 })).toBe(0);
});

test('a gun with a longest range does nothing beyond it, and levels can stretch it', () => {
  const shooter = { guns: [gun({ range: { metres: 30, perBoon: 2 } })] as const };
  expect(totalOf({ shooter, distance: 30 })).toBeGreaterThan(0);
  expect(totalOf({ shooter, distance: 31 })).toBe(0);
  expect(totalOf({ shooter, me: { level: 2 }, distance: 31 })).toBeGreaterThan(0);
});

test('damage that grows over time counts only the seconds that were chosen', () => {
  const ramp = { seconds: { base: 2 }, fromPercent: { base: 0 }, toPercent: { base: 100 } };
  const shooter = withAbility({ hits: [hit({ flat: { base: 100 }, overTime: { seconds: { base: 4 }, every: 0.5, isPerSecond: true, ramp } })] });
  const lasting = (seconds: number | null) => totalOf({ shooter, steps: [{ kind: 'ability', ability: 0, times: 1, seconds }] });
  expect(lasting(1)).toBeCloseTo(25);
  expect(lasting(2)).toBeCloseTo(100);
  expect(lasting(null)).toBeCloseTo(300);
});

test('later hits can do a share of the first one', () => {
  const later = hit({ id: 'later', label: 'Later', flat: { base: 100 }, factor: { kind: 'percent', amount: { base: 65 } }, times: { base: 4 }, skipsFirst: true });
  expect(totalOf({ shooter: withAbility({ hits: [hit({ flat: { base: 100 } }), later] }), steps: [cast(0)] })).toBeCloseTo(295);
});

test('close and long range items count only at their own range', () => {
  const items = [
    item(1, { boosts: [boost('closeGunDamage', 50, { trigger: 'closeRange', reach: { is: 'within', metres: { base: 12 } } })] }),
    item(2, { boosts: [boost('farGunDamage', 100, { trigger: 'farRange', reach: { is: 'beyond', metres: { base: 12 } } })] }),
  ];
  expect(totalOf({ items, me: { items: [1, 2] }, distance: 12 })).toBeCloseTo(15);
  expect(totalOf({ items, me: { items: [1, 2] }, distance: 18 })).toBeCloseTo(20);
});

test('a wound that needs a close hit does nothing from far away', () => {
  const reach = { is: 'within', metres: { base: 8 } } as const;
  const stalker = item(1, {
    hits: [hit({ trigger: 'bullet', flat: { base: 30 }, cooldown: { base: 60 }, reach })],
    boosts: [boost('bulletResist', -10, { to: 'enemy', trigger: 'bullet', when: 'after a hit in close range', reach })],
  });
  const fight = { items: [stalker], me: { items: [1] }, steps: [shots(1, 0), shots(1, 0)] };
  expect(rowTotals({ ...fight, distance: 8 }).map(Math.round)).toEqual([40, 11]);
  expect(rowTotals({ ...fight, distance: 9 }).map(Math.round)).toEqual([10, 10]);
});

test('money spent on one kind of item adds its bonus once a mark is reached', () => {
  const items = [item(1, { price: 800 }), item(2, { price: 1600 }), item(3, { price: 5000, kind: 'spirit' })];
  const investment = { weapon: [{ souls: 800, bonus: 9 }, { souls: 2400, bonus: 15 }], vitality: [], spirit: [] };
  expect(totalOf({ items, investment, me: { items: [1] } })).toBeCloseTo(10.9);
  expect(totalOf({ items, investment, me: { items: [1, 2] } })).toBeCloseTo(11.5);
  expect(totalOf({ items, investment, me: { items: [3] } })).toBeCloseTo(10);
});

test('an enemy debuff that lands with an ability helps only the steps after it', () => {
  const shooter = withAbility({
    hits: [hit({ flat: { base: 100 } })],
    boosts: [boost('spiritResist', -20, { to: 'enemy', trigger: 'switch', when: 'after it hits' })],
  });
  expect(rowTotals({ shooter, steps: [cast(0), cast(0)] }).map(Math.round)).toEqual([100, 120]);
});

test('an ability that raises gun damage counts only after it is cast, unless it is passive', () => {
  const boosts = [boost('gunDamage', 100, { trigger: 'switch', when: 'while active' })];
  const steps = [shots(1), cast(0), shots(1)];
  expect(rowTotals({ shooter: withAbility({ boosts }), steps })).toEqual([10, 0, 20]);
  expect(rowTotals({ shooter: withAbility({ boosts, isPassive: true }), steps })).toEqual([20, 0, 20]);
});

test('the bullet that applies a debuff does not gain from it', () => {
  const items = [item(1, { boosts: [boost('bulletResist', -50, { to: 'enemy', trigger: 'bullet', when: 'after a bullet hits' })] })];
  expect(totalOf({ items, me: { items: [1] }, steps: [shots(3)] })).toBeCloseTo(10 + 15 + 15);
});

test('upgrades raise the amount, and locked hits stay out', () => {
  const shooter = withAbility({
    hits: [
      hit({ flat: { base: 100, upgrades: [{ tier: 1, change: 'add', by: 20 }, { tier: 2, change: 'addPercent', by: 50 }] } }),
      hit({ id: 'late', label: 'Late', flat: { base: 1000 }, fromTier: 3 }),
    ],
  });
  const damageAt = (upgrade: 0 | 1 | 2 | 3) => totalOf({ shooter, me: { upgrades: [upgrade, 0, 0, 0] }, steps: [cast(0)] });
  expect([damageAt(0), damageAt(1), damageAt(2), damageAt(3)]).toEqual([100, 120, 180, 1180]);
});

test('a shield is eaten before health', () => {
  const items = [item(1, { boosts: [boost('shield', 25)] })];
  const fight = simulate(setup({ items, enemy: { items: [1] }, steps: [shots(2), shots(2)] }));
  expect(fight.shield).toBe(25);
  expect(fight.shieldLeft).toBe(0);
  expect(fight.rows.map(({ healthAfter }) => healthAfter)).toEqual([1000, 985]);
  expect(fight.healthLeft).toBe(985);
});

test('says which step, bullet and second kills, and how much was to spare', () => {
  const fight = simulate(setup({ target: { health: 35 }, steps: [shots(2), shots(3)] }));
  expect(fight.kill).toEqual({ row: 1, seconds: 1.5, bullets: 4 });
  expect(fight.healthLeft).toBe(0);
  expect(fight.overkill).toBeCloseTo(15);
});

test('nobody dies when health is left', () => {
  const fight = simulate(setup({ target: { health: 35 }, steps: [shots(3)] }));
  expect(fight.kill).toBeNull();
  expect(fight.healthLeft).toBeCloseTo(5);
});

test('an empty magazine costs a reload', () => {
  const shooter = { guns: [gun({ magazine: 2 })] as const };
  const fight = simulate(setup({ shooter, target: { health: 50 }, steps: [shots(5)] }));
  expect(fight.rows[0]?.shot?.reloads).toBe(2);
  expect(fight.kill?.seconds).toBeCloseTo(4 * 0.5 + 2 * 2);
});

test('counters add up to their limit', () => {
  const items = [item(1, { counters: [{ id: 'kills', label: 'Kills', max: { base: 3 }, start: 1, gives: { stat: 'gunDamage', amount: { base: 10 }, to: 'self' } }] })];
  const damageWith = (counts: Record<string, number>) => totalOf({ items, me: { items: [1], counts } });
  expect(damageWith({})).toBeCloseTo(11);
  expect(damageWith({ 'item:1:count:kills': 2 })).toBeCloseTo(12);
  expect(damageWith({ 'item:1:count:kills': 50 })).toBeCloseTo(13);
});

test('a counted ability hit is multiplied by its count', () => {
  const shooter = withAbility({
    hits: [hit({ flat: { base: 10 }, counter: 'knives' })],
    counters: [{ id: 'knives', label: 'Knives', max: null, start: 2 }],
  });
  expect(totalOf({ shooter, steps: [cast(0)] })).toBe(20);
  expect(totalOf({ shooter, me: { counts: { 'ability:11:count:knives': 5 } }, steps: [cast(0)] })).toBe(50);
});

test('an item hit waits for its cooldown', () => {
  const items = [item(1, { hits: [hit({ label: 'Extra', trigger: 'bullet', flat: { base: 7 }, cooldown: { base: 1.2 } })] })];
  const { rows } = simulate(setup({ items, me: { items: [1] }, steps: [shots(7)] }));
  expect(rows[0]?.parts).toContainEqual({ label: 'Extra', type: 'spirit', damage: 21, count: 3 });
});

test('a hit that happens by chance counts as its average', () => {
  const items = [item(1, { hits: [hit({ type: 'gun', trigger: 'bullet', chancePercent: { base: 25 }, factor: { kind: 'percentOfBullet', amount: { base: 100 } } })] })];
  expect(totalOf({ items, me: { items: [1] }, steps: [shots(4)] })).toBeCloseTo(50);
});

test('an item that needs a big ability hit ignores a small one', () => {
  const items = [item(1, { hits: [hit({ trigger: 'bigAbilityHit', type: 'pure', flat: { base: 40 }, threshold: { base: 80 } })] })];
  const damageWith = (base: number) => totalOf({ items, me: { items: [1] }, shooter: withAbility({ hits: [hit({ flat: { base } })] }), steps: [cast(0)] });
  expect(damageWith(79)).toBe(79);
  expect(damageWith(80)).toBe(120);
});

test('damage over time ticks for the chosen seconds', () => {
  const shooter = withAbility({ hits: [hit({ flat: { base: 20 }, overTime: { seconds: { base: 5 }, every: 0.5, isPerSecond: true } })] });
  expect(totalOf({ shooter, steps: [cast(0)] })).toBeCloseTo(100);
  expect(totalOf({ shooter, steps: [{ kind: 'ability', ability: 0, times: 1, seconds: 2 }] })).toBeCloseTo(40);
});

test('decay cannot kill, but the same damage without that rule can', () => {
  const decay = hit({ label: 'Decay', flat: { base: 500 } });
  const items = [item(1, { hits: [{ ...decay, cannotKill: true }] }), item(2, { hits: [decay] })];
  const against = (id: number) => simulate(setup({ items, target: { health: 100 }, me: { items: [id] }, steps: [press(id)] }));
  expect(against(1)).toMatchObject({ healthLeft: 1, kill: null });
  expect(against(2)).toMatchObject({ healthLeft: 0, kill: { row: 0 } });
});

test('a low health bonus lands only on an enemy under half health', () => {
  const shooter = withAbility({ hits: [hit({ flat: { base: 100 }, when: 'enemy under 50% health', isOnByDefault: false, needsEnemyUnderHalfHealth: true })] });
  expect(rowTotals({ shooter, target: { health: 40 }, steps: [cast(0), shots(2), cast(0)] })).toEqual([0, 20, 100]);
});

test('damage from missing, current and full health differs', () => {
  const damageFrom = (of: 'current' | 'max' | 'missing') =>
    rowTotals({ shooter: withAbility({ hits: [hit({ healthShare: { percent: { base: 10 }, of } })] }), target: { health: 100 }, steps: [shots(3), cast(0)] })[1];
  expect(damageFrom('current')).toBeCloseTo(7);
  expect(damageFrom('max')).toBeCloseTo(10);
  expect(damageFrom('missing')).toBeCloseTo(3);
});

test('the heavy melee bonus is for the first heavy swing', () => {
  const items = [item(1, { boosts: [boost('meleeDamage', 25, { trigger: 'nextHeavyMelee', when: 'next heavy melee only' })] })];
  expect(rowTotals({ items, me: { items: [1] }, steps: [swing('light'), swing('heavy'), swing('heavy')] })).toEqual([50, 125, 100]);
});

test('spirit for one ability does not help the others', () => {
  const nuke = [hit({ flat: { base: 100, scale: { with: 'spirit', by: 1 } } })];
  const shooter = { abilities: [ability(11, { hits: nuke }), ability(12, { hits: nuke }), ability(13), ability(14)] as const };
  const items = [item(1, { boosts: [boost('spirit', 30, { trigger: 'chosenAbility', scope: 'chosenAbility', when: 'chosen ability only' })] })];
  expect(rowTotals({ shooter, items, me: { items: [1] }, steps: [cast(0), cast(1)] })).toEqual([130, 100]);
});

test('resist that grows with spirit does not protect from melee', () => {
  const target = { perBoon: { health: 0, melee: 0, spirit: 10, bulletResist: 0, spiritResist: 0 }, perSpirit: { bulletResist: 1, spiritResist: 0, fireRate: 0, heavyMelee: 0 } };
  expect(rowTotals({ target, enemy: { level: 3 }, steps: [shots(1), swing('light')] })).toEqual([8, 50]);
});

test('armour piercing bullets pass resist for their share of the bullets', () => {
  const items = [
    item(1, { boosts: [boost('armorPierce', 60, { to: 'enemy', trigger: 'switch', when: 'chance on each bullet' })] }),
    item(2, { boosts: [boost('bulletResist', 50)] }),
  ];
  expect(totalOf({ items, enemy: { items: [2] } })).toBeCloseTo(5);
  const { total, rows, enemy } = simulate(setup({ items, me: { items: [1] }, enemy: { items: [2] } }));
  expect(total).toBeCloseTo(8);
  expect(rows[0]?.resistPercent.bullet).toBeCloseTo(20);
  expect(enemy.resistPercent.bullet).toBeCloseTo(50);
  expect(totalOf({ items, enemy: { items: [1, 2], switches: { 'item:1:when:chance on each bullet': true } } })).toBeCloseTo(5);
});

test('a switch turned off by hand takes the bonus away', () => {
  const items = [item(1, { boosts: [boost('gunDamage', 50, { trigger: 'switch', when: 'after a dash' })] })];
  expect(totalOf({ items, me: { items: [1] } })).toBeCloseTo(15);
  expect(totalOf({ items, me: { items: [1], switches: { 'item:1:when:after a dash': false } } })).toBeCloseTo(10);
});

test('ignores items nobody knows, and falls back to the first hero', () => {
  expect(totalOf({ me: { items: [404] }, steps: [press(404), shots(1)] })).toBe(10);
  expect(totalOf({ me: { hero: 'removed-hero' } })).toBe(10);
});
