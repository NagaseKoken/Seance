import { expect, test } from 'vitest';
import type { Boost, HeroRules, Stat } from '@/damage/model';
import type { Step } from '@/damage/fight';
import { simulate } from '.';
import { ability, boost, cast, hit, item, setup, shots, swing } from './samples';

const nuke = hit({ flat: { base: 100, scale: { with: 'spirit', by: 1 } } });
const lasting = hit({ flat: { base: 10 }, overTime: { seconds: { base: 4, scale: { with: 'abilityDuration', by: 0 } }, every: 1, isPerSecond: false } });
const abilities = [ability(11, { hits: [nuke] }), ability(12, { hits: [lasting] }), ability(13, { hits: [nuke], hasCharges: true }), ability(14, { hits: [nuke] })] as const;
const totals = (boosts: readonly Boost[], steps: readonly Step[], owner: 'me' | 'enemy' = 'me', target: Partial<HeroRules> = {}) =>
  simulate(setup({ shooter: { abilities }, target, items: [item(1, { boosts })], [owner]: { items: [1] }, steps })).rows.map(({ total }) => Math.round(total));

test.each<{ name: string; boosts: Boost[]; steps: Step[]; owner?: 'me' | 'enemy'; expected: number[] }>([
  { name: 'damage per bullet', boosts: [boost('gunDamagePerBullet', 5)], steps: [shots(2)], expected: [30] },
  { name: 'spirit damage per bullet', boosts: [boost('spiritDamagePerBullet', 5)], steps: [shots(2)], expected: [30] },
  { name: 'all damage', boosts: [boost('allDamage', 20)], steps: [shots(1), cast(0)], expected: [12, 120] },
  { name: 'damage taken by the enemy', boosts: [boost('damageTaken', 20, { to: 'enemy' })], steps: [shots(1), cast(0)], expected: [12, 120] },
  { name: 'spirit damage', boosts: [boost('spiritDamage', 20)], steps: [shots(1), cast(0)], expected: [10, 120] },
  { name: 'spirit power in percent', boosts: [boost('spirit', 10), boost('spiritPercent', 50)], steps: [cast(0)], expected: [115] },
  { name: 'half of gun damage in melee', boosts: [boost('gunDamage', 40)], steps: [swing('light')], expected: [60] },
  { name: 'melee resist', boosts: [boost('meleeResist', 20)], steps: [swing('light')], owner: 'enemy', expected: [40] },
  { name: 'what weakens the attacker', boosts: [boost('gunDamage', -50, { to: 'enemy' })], steps: [shots(2)], owner: 'enemy', expected: [10] },
  { name: 'spirit damage for the ultimate only', boosts: [boost('spiritDamage', 50, { scope: 'ultimate' })], steps: [cast(0), cast(3)], expected: [100, 150] },
  { name: 'spirit power for charged abilities only', boosts: [boost('spirit', 50, { scope: 'chargedAbility' })], steps: [cast(0), cast(2)], expected: [100, 150] },
  { name: 'duration of one ability', boosts: [boost('abilityDuration', 50, { scope: 'nextAbility' })], steps: [cast(1)], expected: [60] },
  { name: 'gun damage above half health', boosts: [boost('gunDamage', 100, { trigger: 'enemyAboveHalfHealth' })], steps: [shots(1)], expected: [20] },
])('counts $name', ({ boosts, steps, owner, expected }) => {
  expect(totals(boosts, steps, owner)).toEqual(expected);
});

test.each<{ stat: Stat; expected: { maxHealth: number; shield: number } }>([
  { stat: 'healthPercent', expected: { maxHealth: 1100, shield: 0 } },
  { stat: 'shieldOfMaxHealth', expected: { maxHealth: 1000, shield: 100 } },
])('10 $stat changes what the enemy has to lose', ({ stat, expected }) => {
  expect(simulate(setup({ items: [item(1, { boosts: [boost(stat, 10)] })], enemy: { items: [1] } }))).toMatchObject(expected);
});

test.each<{ trigger: 'headshot' | 'melee' | 'chosenAbility' | 'ultimate' | 'spiritDamageDealt' | 'bulletBuildUp'; does: Step; not: Step }>([
  { trigger: 'headshot', does: shots(1, 1), not: shots(1) },
  { trigger: 'melee', does: swing('light'), not: shots(1) },
  { trigger: 'chosenAbility', does: cast(0), not: shots(1) },
  { trigger: 'ultimate', does: cast(3), not: cast(0) },
  { trigger: 'spiritDamageDealt', does: cast(0), not: shots(1) },
  { trigger: 'bulletBuildUp', does: shots(4), not: shots(3) },
])('an item hit on $trigger happens then and only then', ({ trigger, does, not }) => {
  const items = [item(1, { hits: [hit({ label: 'Extra', trigger, flat: { base: 7 }, threshold: { base: 1 } })] })];
  const landed = (step: Step) => simulate(setup({ shooter: { abilities }, items, me: { items: [1] }, steps: [step] })).rows[0]?.parts.some(({ label }) => label === 'Extra');
  expect([landed(does), landed(not)]).toEqual([true, false]);
});

test('pressing an item twice hits twice', () => {
  const items = [item(1, { hits: [hit({ flat: { base: 7 } })] })];
  expect(simulate(setup({ items, me: { items: [1] }, steps: [{ kind: 'item', item: 1, times: 2 }] })).total).toBe(14);
});
