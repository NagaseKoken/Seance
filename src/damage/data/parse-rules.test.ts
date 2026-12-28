import { expect, test } from 'vitest';
import { fingerprintOf } from './fingerprint';
import { parseRules } from './parse-rules';
import { readRulebook } from './rulebook';
import { source } from './source';

const ART = 'https://assets-bucket.deadlock-api.com/assets-api-res/images';

const ability = (className: string, details: object = {}) => ({
  id: 1,
  class_name: className,
  name: className,
  image_webp: `${ART}/abilities/test.webp`,
  description: {},
  properties: { AbilityCooldown: { value: '30' } },
  tooltip_details: { info_sections: [] },
  upgrades: [],
  ...details,
});

const hero = (name: string, details: object = {}) => ({
  id: 1,
  class_name: `hero_${name.toLowerCase()}`,
  name,
  player_selectable: true,
  disabled: false,
  images: { icon_hero_card_webp: `${ART}/card.webp`, name_image: `${ART}/name.svg` },
  items: { weapon_primary: 'gun', signature1: 'first', signature2: 'second', signature3: 'third', signature4: 'fourth' },
  starting_stats: { max_health: { value: 700 }, light_melee_damage: { value: 50 }, heavy_melee_damage: { value: 116 } },
  scaling_stats: { EFireRate: { scale: 0.2 } },
  standard_level_up_upgrades: { MODIFIER_VALUE_BASE_HEALTH_FROM_LEVEL: 40, MODIFIER_VALUE_BASE_BULLET_DAMAGE_FROM_LEVEL_ALT_FIRE: 1.5 },
  level_info: { 1: { required_gold: 0 }, 10: { required_gold: 9000 }, 2: { required_gold: 200 } },
  cost_bonuses: {
    weapon: [{ gold_threshold: 800, bonus: 9 }],
    vitality: [{ gold_threshold: 800, bonus: 8 }],
    spirit: [{ gold_threshold: 800, bonus: 7 }],
  },
  ...details,
});

const gun = (className: string, details: object = {}) => ({
  class_name: className,
  weapon_info: {
    bullet_damage: 10,
    cycle_time: 0.25,
    bullets: 1,
    clip_size: 20,
    reload_duration: 2,
    crit_bonus_start: 1.65,
    damage_falloff_start_range: 787.4,
    damage_falloff_end_range: 1968.5,
    damage_falloff_end_scale: 0.1,
    ...details,
  },
});

const shopItem = (details: object = {}) => ({
  type: 'upgrade',
  id: 1,
  class_name: 'upgrade_test',
  name: 'Test Item',
  shopable: true,
  cost: 800,
  item_slot_type: 'spirit',
  shop_image_webp: `${ART}/items/spirit/test.webp`,
  is_active_item: false,
  description: {},
  properties: {},
  tooltip_sections: [],
  ...details,
});

const times = <T>(count: number, make: (index: number) => T): T[] => Array.from({ length: count }, (_, index) => make(index));

const fillerHeroes = times(30, (index) => hero(`Filler ${index}`, { id: 100 + index }));
const fillerItems = times(100, (index) => shopItem({ id: 100 + index, class_name: `upgrade_${index}`, name: `Filler ${index}` }));
const otherAbilities = ['second', 'third', 'fourth'].map((className) => ability(className));

const crowText = {
  desc: 'Deals <b>40</b> damage, then a bleed.',
  t1_desc: '-10s Cooldown',
  t2_desc: '+30 Damage',
  t3_desc: 'Impact hits harder',
};

const crowProperties = {
  AbilityCooldown: { value: '30' },
  ImpactDamage: {
    value: 40,
    label: 'Impact Damage',
    css_class: 'tech_damage',
    scale_function: { class_name: 'scale_function_tech_damage', stat_scale: 0.7 },
  },
  DebuffDuration: { value: '5s', scale_function: { class_name: 'scale_function_tech_duration' } },
  TickRate: { value: '0.5' },
  BleedPercent: { value: '2.2' },
};

const crow = (details: object = {}) =>
  ability('first', {
    description: crowText,
    properties: crowProperties,
    upgrades: [
      { property_upgrades: [{ name: 'AbilityCooldown', bonus: '-10' }] },
      { property_upgrades: [{ name: 'ImpactDamage', bonus: '30' }] },
      { property_upgrades: [{ name: 'ImpactDamage', bonus: 0.3, upgrade_type: 'EAddToScale', scale_stat_filter: 'ETechPower' }] },
    ],
    ...details,
  });

const IMPACT = {
  base: 40,
  scale: { with: 'spirit', by: 0.7 },
  upgrades: [
    { tier: 2, change: 'add', by: 30 },
    { tier: 3, change: 'addToScale', by: 0.3 },
  ],
};

const noFacts = { startingSouls: 600, heroes: {}, guns: {} };
const fingerprint = (entry: object) => fingerprintOf({ from: source.parse(entry), sharedNames: new Set(['AbilityCooldown']) });

const crowBook = readRulebook({
  abilities: {
    first: {
      fingerprint: fingerprint(crow()),
      hits: [
        { label: 'Impact', type: 'spirit', flat: 'ImpactDamage' },
        {
          label: 'Bleed',
          type: 'spirit',
          healthShare: { percent: 'BleedPercent', of: 'current' },
          overTime: { seconds: 'DebuffDuration', every: 'TickRate', isPerSecond: true },
        },
      ],
    },
  },
  items: {},
  notInTheApi: noFacts,
});

const emptyBook = readRulebook({ abilities: {}, items: {}, notInTheApi: noFacts });

interface Answer {
  heroes?: object[];
  items?: object[];
  abilities?: object[];
  weapons?: object[];
  rulebook?: typeof emptyBook;
}

const parse = ({ heroes = [], items = [], abilities = [ability('first')], weapons = [], rulebook = emptyBook }: Answer) =>
  parseRules(
    {
      heroes: [...heroes, ...fillerHeroes],
      upgrades: [...items, ...fillerItems],
      abilities: [...abilities, ...otherAbilities],
      weapons: [gun('gun'), ...weapons],
    },
    rulebook,
  );

const heroOf = (answer: Answer) => parse({ heroes: [hero('Vindicta')], ...answer }).heroes.find(({ slug }) => slug === 'vindicta');

const firstAbility = (entry: object, rulebook = crowBook) => heroOf({ abilities: [entry], rulebook })?.abilities[0];

const itemOf = (details: object, rulebook = emptyBook) =>
  parse({ items: [shopItem(details)], rulebook }).items.find(({ slug }) => slug === 'test-item');

test('looks up every number of a known ability, with its scaling and upgrades', () => {
  expect(firstAbility(crow())).toMatchObject({
    trust: 'checked',
    isPassive: false,
    upgrades: ['-10s cooldown', '+30 damage', 'Impact hits harder'],
    hits: [
      { id: 'impact', trigger: 'cast', flat: IMPACT, isOnByDefault: true, when: null },
      {
        id: 'bleed',
        healthShare: { percent: { base: 2.2 }, of: 'current' },
        overTime: { seconds: { base: 5, scale: { with: 'abilityDuration', by: 0 } }, every: 0.5, isPerSecond: true },
      },
    ],
  });
});

test('follows a balance change without doubting the rules', () => {
  const rebalanced = crow({
    description: { ...crowText, desc: 'Deals <b>55.5</b> damage, then a bleed.', t2_desc: '+45 Damage' },
    properties: { ...crowProperties, ImpactDamage: { value: '55.5' } },
  });
  const read = firstAbility(rebalanced);
  expect(read?.trust).toBe('checked');
  expect(read?.hits[0]?.flat?.base).toBe(55.5);
});

test.each([
  ['its text', crow({ description: { ...crowText, desc: 'Deals 40 damage and heals you.' } })],
  ['its properties', crow({ properties: { ...crowProperties, HealAmount: { value: 80 } } })],
  ['what an upgrade does', crow({ upgrades: [{ property_upgrades: [{ name: 'TickRate', bonus: 1 }] }] })],
])('marks an ability as changed when the game changes %s, and keeps its rules', (_, changed) => {
  const read = firstAbility(changed);
  expect(read?.trust).toBe('changed');
  expect(read?.hits.map(({ id }) => id)).toEqual(['impact', 'bleed']);
});

test('drops only the rule whose property is gone', () => {
  const { AbilityCooldown, ImpactDamage, DebuffDuration, TickRate } = crowProperties;
  const read = firstAbility(crow({ properties: { AbilityCooldown, ImpactDamage, DebuffDuration, TickRate } }));
  expect(read?.trust).toBe('changed');
  expect(read?.hits.map(({ id }) => id)).toEqual(['impact']);
});

test('drops a hit that counts something the game no longer has', () => {
  const rulebook = readRulebook({
    abilities: {
      first: {
        fingerprint: 'old',
        hits: [{ label: 'Per knife', type: 'spirit', flat: 'ImpactDamage', counter: 'knives' }],
        boosts: [{ stat: 'fireRate', amount: 'TickRate', counter: 'marks' }],
        counters: [
          { id: 'knives', label: 'Knives', max: 'MaxKnives' },
          { id: 'marks', label: 'Marks', max: null },
        ],
      },
    },
    items: {},
    notInTheApi: noFacts,
  });
  const read = firstAbility(crow(), rulebook);
  expect(read?.hits).toEqual([]);
  expect(read?.boosts).toHaveLength(1);
  expect(read?.counters.map(({ id }) => id)).toEqual(['marks']);
});

test('reads a new hero with a new ability by itself', () => {
  const blast = ability('first', {
    properties: {
      AbilityCooldown: { value: '20' },
      AbilityDuration: { value: '4' },
      TickRate: { value: '0.5' },
      Damage: { value: '80', label: 'Damage', css_class: 'tech_damage', scale_function: { class_name: 'scale_function_tech_damage', stat_scale: 1.2 } },
      BurnDPS: { value: '10', label: 'Damage Per Second', css_class: 'tech_damage' },
      SelfDamage: { value: '30', label: 'Self Damage', css_class: 'tech_damage' },
      ResistLoss: { value: '-8', provided_property_type: 'MODIFIER_VALUE_BULLET_AND_MELEE_RESIST_REDUCTION', usage_flags: ['ConditionallyApplied'] },
      BonusFireRate: { value: '0', provided_property_type: 'MODIFIER_VALUE_FIRE_RATE' },
    },
    upgrades: [{ property_upgrades: [] }, { property_upgrades: [{ name: 'BonusFireRate', bonus: '15' }] }],
  });
  const read = firstAbility(blast, emptyBook);
  expect(read?.trust).toBe('automatic');
  expect(read?.hits).toEqual([
    expect.objectContaining({ label: 'Damage', type: 'spirit', trigger: 'cast', flat: { base: 80, scale: { with: 'spirit', by: 1.2 } } }),
    expect.objectContaining({ label: 'Damage per second', overTime: { seconds: { base: 4 }, every: 0.5, isPerSecond: true } }),
  ]);
  expect(read?.boosts.map(({ stat, to, amount, fromTier }) => ({ stat, to, base: amount.base, fromTier }))).toEqual([
    { stat: 'bulletResist', to: 'enemy', base: -8, fromTier: undefined },
    { stat: 'meleeResist', to: 'enemy', base: -8, fromTier: undefined },
    { stat: 'fireRate', to: 'self', base: 0, fromTier: 2 },
  ]);
});

const innate = (...properties: string[]) => ({ section_type: 'innate', section_attributes: [{ properties }] });
const active = (...properties: string[]) => ({ section_type: 'active', section_attributes: [{ properties }] });

const health = { value: '75', provided_property_type: 'MODIFIER_VALUE_HEALTH_MAX' };
const fireRate = { value: '9', provided_property_type: 'MODIFIER_VALUE_FIRE_RATE' };

test('reads a new item by itself: what always counts, what it does when used, and its damage', () => {
  const read = itemOf({
    is_active_item: true,
    properties: {
      BonusHealth: health,
      HiddenHealth: health,
      ActiveFireRate: { ...fireRate, usage_flags: ['ConditionallyApplied'] },
      Damage: { value: '120', label: 'Damage', css_class: 'tech_damage' },
    },
    tooltip_sections: [innate('BonusHealth'), active('ActiveFireRate', 'Damage')],
  });
  expect(read?.trust).toBe('automatic');
  expect(read?.boosts.map(({ stat, trigger, when, amount }) => [stat, trigger, when, amount.base])).toEqual([
    ['health', 'always', null, 75],
    ['fireRate', 'switch', 'item active', 9],
  ]);
  expect(read?.hits).toEqual([expect.objectContaining({ id: 'damage', trigger: 'cast', flat: { base: 120 } })]);
});

test('doubts a known ability whose number can no longer be read', () => {
  const unreadable = { value: null, css_class: 'tech_damage' };
  const strange = { value: '45', scale_function: { class_name: 'scale_function_new', stat_scale: 0.5 } };
  for (const property of [unreadable, strange]) {
    const entry = ability('first', { properties: { Damage: property } });
    const rulebook = readRulebook({
      abilities: { first: { fingerprint: fingerprint(entry), hits: [{ label: 'Hit', type: 'spirit', flat: 'Damage' }] } },
      items: {},
      notInTheApi: noFacts,
    });
    expect(firstAbility(entry, rulebook)?.trust).toBe('changed');
  }
});

test('doubts a rule that was written for other numbers', () => {
  const entry = (value: string) => ability('first', { properties: { Damage: { value } } });
  const rulebook = readRulebook({
    abilities: {
      first: {
        fingerprint: fingerprint(entry('5')),
        writtenFor: { Damage: [5, 0] },
        hits: [{ label: 'Hit', type: 'spirit', flat: 1050 }],
      },
    },
    items: {},
    notInTheApi: noFacts,
  });
  expect(firstAbility(entry('5'), rulebook)?.trust).toBe('checked');
  expect(firstAbility(entry('6'), rulebook)?.trust).toBe('changed');
});

test('reads from the game how close a new close range item needs you to be', () => {
  const read = itemOf({
    properties: {
      CloseDamage: { value: '20', provided_property_type: 'MODIFIER_VALUE_CLOSE_RANGE_WEAPON_DAMAGE_INCREASE' },
      CloseRange: { value: '14m', provided_property_type: 'MODIFIER_VALUE_BONUS_WEAPON_DAMAGE_CLOSE_RANGE_MAX_RANGE' },
    },
    tooltip_sections: [innate('CloseDamage')],
  });
  expect(read?.boosts).toEqual([
    expect.objectContaining({ stat: 'closeGunDamage', amount: { base: 20 }, reach: { is: 'within', metres: { base: 14 } } }),
  ]);
});

test('adds the stats a known item always gives to its written rules, without counting one twice', () => {
  const details = { properties: { BonusHealth: health, BonusFireRate: fireRate }, tooltip_sections: [innate('BonusHealth', 'BonusFireRate')] };
  const rulebook = readRulebook({
    abilities: {},
    items: {
      upgrade_test: {
        fingerprint: fingerprint(shopItem(details)),
        boosts: [{ stat: 'fireRate', amount: 'BonusFireRate', trigger: 'headshot', when: 'after a headshot' }],
      },
    },
    notInTheApi: noFacts,
  });
  const read = itemOf(details, rulebook);
  expect(read?.trust).toBe('checked');
  expect(read?.boosts.map(({ stat, trigger }) => [stat, trigger])).toEqual([
    ['health', 'always'],
    ['fireRate', 'headshot'],
  ]);
});

test('reads the gun, the second gun and the facts the game data leaves out', () => {
  const rulebook = readRulebook({
    abilities: {},
    items: {},
    notInTheApi: {
      startingSouls: 600,
      heroes: {},
      guns: { gun: { headshotBonusPercent: -20 }, alt: { cannotHeadshot: true, ammoPerShot: 3 } },
    },
  });
  const items = { ...hero('Vindicta').items, weapon_secondary: 'alt' };
  const known = hero('Vindicta', { items });
  const starting_stats = { ...known.starting_stats, bullet_armor_damage_reduction: { value: -4 }, tech_armor_damage_reduction: { value: 8 } };
  const read = heroOf({
    heroes: [{ ...known, starting_stats }],
    weapons: [gun('alt', { bullet_damage: 52, bullets: 3, burst_shot_count: 2, intra_burst_cycle_time: 0.05 })],
    rulebook,
  });
  expect(read).toMatchObject({
    health: 700,
    headshotBonusTaken: 1,
    innate: { bulletResist: -4, spiritResist: 8 },
    perBoon: { health: 40, spirit: 0 },
    perSpirit: { fireRate: 0.2 },
  });
  expect(read?.guns[0]).toMatchObject({ label: 'Gun', damage: 10, magazine: 20, burst: null, falloff: { startMetres: 20, endMetres: 50, endShare: 0.1 } });
  expect(read?.guns[0].headshotMultiplier).toBeCloseTo(1.52);
  expect(read?.guns[1]).toMatchObject({
    label: 'Alt fire',
    damage: 52,
    damagePerBoon: 1.5,
    pelletsOnOneTarget: 3,
    ammoPerShot: 3,
    burst: { shots: 2, secondsBetween: 0.05 },
    headshotMultiplier: null,
  });
});

test('reads levels in order and what the shop gives for souls spent', () => {
  const { soulsForLevel, investment } = parse({});
  expect(soulsForLevel).toEqual([0, 800, 9600]);
  expect(investment.spirit).toEqual([{ souls: 800, bonus: 7 }]);
});

test('skips a hero or item that cannot be read and keeps the rest', () => {
  const { heroes, items } = parse({
    heroes: [
      hero('Whole'),
      hero('No gun', { id: 2, items: { ...hero('x').items, weapon_primary: 'gone' } }),
      hero('No ability', { id: 3, items: { ...hero('x').items, signature3: 'gone' } }),
      hero('No health', { id: 4, starting_stats: {} }),
      hero('No picture', { id: 5, images: {} }),
    ],
    items: [shopItem({ name: 'Whole Item' }), shopItem({ id: 2, name: 'Free Item', cost: null })],
  });
  const isNew = ({ name }: { name: string }) => !name.startsWith('Filler');
  expect(heroes.filter(isNew).map(({ name }) => name)).toEqual(['Whole']);
  expect(items.filter(isNew).map(({ name }) => name)).toEqual(['Whole Item']);
});

test('refuses an answer with far too few heroes or items', () => {
  const answer = { heroes: fillerHeroes, upgrades: fillerItems, abilities: [ability('first'), ...otherAbilities], weapons: [gun('gun')] };
  expect(() => parseRules(answer, emptyBook)).not.toThrow();
  expect(() => parseRules({ ...answer, heroes: fillerHeroes.slice(1) }, emptyBook)).toThrow('only 29 heroes');
  expect(() => parseRules({ ...answer, weapons: [] }, emptyBook)).toThrow('only 0 heroes');
  expect(() => parseRules({ ...answer, upgrades: fillerItems.slice(1) }, emptyBook)).toThrow('only 99 shop items');
});
