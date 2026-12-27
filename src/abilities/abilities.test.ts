import { expect, test } from 'vitest';
import { parseAbilities } from './parse';

const ICON = 'https://assets-bucket.deadlock-api.com/assets-api-res/images/abilities/test.webp';

const ability = (className: string, details: object = {}) => ({
  id: 1,
  class_name: className,
  name: className,
  image_webp: ICON,
  description: { desc: 'Does something.' },
  properties: {},
  tooltip_details: { info_sections: [] },
  upgrades: [],
  ...details,
});

const hero = (details: object = {}) => ({
  id: 7,
  name: 'Mo & Krill',
  player_selectable: true,
  disabled: false,
  items: { signature1: 'first', signature2: 'second', signature3: 'third', signature4: 'fourth' },
  ...details,
});

const fillers = [
  ability('second', { id: 2, description: { desc: 'Deals spirit damage behind a barrier.' } }),
  ability('third', { id: 3 }),
  ability('fourth', { id: 4 }),
];

function parseFirst(details: object) {
  const [first] = parseAbilities({ heroes: [hero()], abilities: [...fillers, ability('first', details)] })[7] ?? [];
  if (!first) throw new Error('The hero has no abilities');
  return first;
}

const headline = (...names: string[]) => ({
  info_sections: [{ properties_block: [{ properties: names.map((name) => ({ important_property: name })) }] }],
});

const seconds = (value: string, label: string) => ({ value, label, postfix: 's', css_class: 'duration' });
const cooldown = (value: string) => ({ value, label: 'Cooldown', postfix: 's', css_class: 'cooldown' });
const damage = (value: string, label = 'Damage') => ({ value, label, css_class: 'tech_damage' });

test('lists the four abilities in the order of the hero, with the last one as the ultimate', () => {
  const abilities = parseAbilities({ heroes: [hero()], abilities: [...fillers, ability('first')] })[7] ?? [];
  expect(abilities.map(({ id, isUltimate }) => [id, isUltimate])).toEqual([[1, false], [2, false], [3, false], [4, true]]);
});

test('leaves out heroes nobody can play', () => {
  const heroes = [hero(), hero({ id: 8, player_selectable: false }), hero({ id: 9, disabled: true })];
  expect(Object.keys(parseAbilities({ heroes, abilities: [...fillers, ability('first')] }))).toEqual(['7']);
});

test('leaves out a hero with missing abilities and keeps the others', () => {
  const heroes = [hero(), hero({ id: 8, items: { signature1: 'first' } }), hero({ id: 9, items: { ...hero().items, signature4: 'unknown' } })];
  expect(Object.keys(parseAbilities({ heroes, abilities: [...fillers, ability('first')] }))).toEqual(['7']);
});

test('turns the description into short plain text without icons, keys and wrong capitals', () => {
  const desc =
    '<span class="highlight">Mo & Krill</span> dig, dealing<img src="a.png" alt=""/><svg fill="white"><path d="M1 2"/></svg>\n<span>Spirit Damage</span> .<br><br>Press <svg fill="none"><path/></svg> to stop.<br>Hold [W] to go faster.<br>Gain a Barrier for a few seconds. A third sentence is too much.';
  expect(parseFirst({ description: { desc } }).description).toBe(
    'Mo & Krill dig, dealing spirit damage. Gain a shield for a few seconds.',
  );
});

test('uses the description of the active part when there is no general one', () => {
  const description = { active: '<span>Active:</span> Leap forward.', passive: 'Passive: Gain rage.' };
  expect(parseFirst({ description }).description).toBe('Leap forward.');
  expect(parseFirst({ description: {}, tooltip_details: { info_sections: [{ loc_string: '#not_translated' }] } }).description).toBe('');
});

test('shows damage, range, duration and cooldown, and hides zero and placeholder values', () => {
  const { stats } = parseFirst({
    properties: {
      Damage: damage('100'),
      Placeholder: damage('0.01', 'Melee Damage'),
      SlowPercent: { value: '0', label: 'Move Speed', prefix: '-', postfix: '%', css_class: 'slow' },
      AbilityCooldown: cooldown('30'),
      AbilityCooldownBetweenCharge: seconds('-1.0', 'Charge Delay'),
      AbilityCastRange: { value: '28m', label: 'Cast Range', postfix: 'm', css_class: 'range' },
      AbilityDuration: seconds('4.50', 'Duration'),
    },
    tooltip_details: headline('Placeholder', 'Damage', 'SlowPercent', 'AbilityCooldownBetweenCharge'),
  });
  expect(stats).toEqual([
    { value: '100', label: 'Damage' },
    { value: '28m', label: 'Range' },
    { value: '4.5s', label: 'Lasts' },
    { value: '30s', label: 'Cooldown' },
  ]);
});

test.each(['500m', '1m'])('hides the placeholder range %s', (value) => {
  const AbilityCastRange = { value, label: 'Cast Range', postfix: 'm', css_class: 'range' };
  expect(parseFirst({ properties: { AbilityCastRange } }).stats).toEqual([]);
});

test('says slows, stuns, speeds and lowest to highest damage in plain words', () => {
  const { stats } = parseFirst({
    properties: {
      MinDPS: damage('13', 'Minimum DPS'),
      MaxDPS: damage('58', 'Max DPS'),
      SlowPercent: { value: '28', label: 'Move Speed', prefix: '-', postfix: '%', css_class: 'slow' },
      StunDuration: seconds('1.25', 'Stun Duration'),
    },
    tooltip_details: {
      info_sections: [
        {
          properties_block: [
            {
              properties: [
                { important_property: 'MinDPS' },
                { important_property: 'MaxDPS' },
                { important_property: 'SlowPercent' },
                { important_property: 'StatusEffectStun', status_effect_value: 'StunDuration' },
              ],
            },
          ],
        },
      ],
    },
  });
  expect(stats).toEqual([
    { value: '13 to 58', label: 'Damage per second' },
    { value: '28%', label: 'Slow' },
    { value: '1.25s', label: 'Stun' },
  ]);
});

test('words the upgrades from their text, or from the changed values when there is no text', () => {
  const { upgrades } = parseFirst({
    description: { desc: 'Hits.', t2_desc: '-10 Cooldown <br>Slow targets by -28%', t3_desc: '+25.199999 DPS & +2 m Radius.' },
    properties: { AbilityCharges: { value: '0', label: 'Charges' }, Damage: damage('10') },
    upgrades: [
      { property_upgrades: [{ name: 'AbilityCharges', bonus: '1' }, { name: 'Damage', bonus: 0.6, upgrade_type: 'EAddToScale' }] },
      { property_upgrades: [] },
      { property_upgrades: [] },
    ],
  });
  expect(upgrades).toEqual([
    { tier: 1, text: '+1 charge' },
    { tier: 2, text: '-10s cooldown, slow targets by 28%' },
    { tier: 3, text: '+25.2 damage per second and +2m radius' },
  ]);
});

test('keeps the number of each upgrade when an earlier one has no text', () => {
  expect(parseFirst({ description: { desc: 'Hits.', t2_desc: '+1s Duration' } }).upgrades).toEqual([
    { tier: 2, text: '+1s duration' },
  ]);
});
