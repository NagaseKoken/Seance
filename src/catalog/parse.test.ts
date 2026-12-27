import { expect, test } from 'vitest';
import { parseHeroes, parseItems } from './parse';

const icon = (path: string) => `https://assets-bucket.deadlock-api.com/assets-api-res/images/items/${path}.webp`;

const shopItem = (details: object = {}) => ({
  type: 'upgrade',
  id: 1,
  class_name: 'upgrade_test',
  name: 'Test Item',
  shopable: true,
  cost: 800,
  item_slot_type: 'vitality',
  shop_image_webp: icon('vitality/test'),
  is_active_item: false,
  description: {},
  properties: {},
  tooltip_sections: [],
  ...details,
});

const HEALING_RITE_TEXT =
  'Grant <span class="highlight">Regen</span> and <svg width="60"><path d="M24 49"/></svg><span class="highlight">Sprint Speed</span> to the target. Gets dispelled if you take damage from enemy players or objectives.<br>Can be self-cast.';

const healingRite = (text = HEALING_RITE_TEXT) =>
  shopItem({
    id: 1710079648,
    class_name: 'upgrade_health_stimpak',
    name: 'Healing Rite',
    is_active_item: true,
    shop_image_webp: icon('vitality/healing_rite'),
    description: { desc: text },
    properties: {
      AbilityCooldown: { value: '70', label: 'Cooldown', postfix: 's', css_class: 'cooldown' },
      AbilityCastRange: { value: '30m', label: 'Cast Range', postfix: 'm', css_class: 'range' },
      AbilityUnitTargetLimit: { value: '1' },
      TotalHealthRegen: { value: '300', label: 'Total HP Regen', css_class: 'healing' },
      RegenDuration: { value: '20', label: 'Regen Duration', postfix: 's', css_class: 'duration' },
      BonusSprintSpeed: {
        value: '2m',
        label: 'Sprint Speed',
        prefix: '{s:sign}',
        postfix: 'm',
        css_class: 'move_speed',
        provided_property_type: 'MODIFIER_VALUE_SPRINT_SPEED_BONUS',
        usage_flags: ['ConditionallyApplied'],
      },
    },
    tooltip_sections: [
      {
        section_type: 'active',
        section_attributes: [
          {
            loc_string: text,
            properties: ['AbilityCooldown', 'RegenDuration', 'AbilityCastRange'],
            important_properties: ['TotalHealthRegen', 'BonusSprintSpeed'],
          },
        ],
      },
    ],
  });

const filler = Array.from({ length: 100 }, (_, index) =>
  shopItem({ id: 1000 + index, class_name: `upgrade_filler_${index}`, name: `Filler ${index}`, cost: 6400 }),
);

const parsed = (...entries: object[]) => parseItems([...entries, ...filler]).filter(({ name }) => !name.startsWith('Filler'));

const statsOf = ({ properties, sections }: { properties: Record<string, object>; sections: [string, string[]][] }) =>
  parsed(
    shopItem({
      properties,
      tooltip_sections: sections.map(([section_type, important_properties]) => ({
        section_type,
        section_attributes: [{ important_properties }],
      })),
    }),
  ).flatMap(({ stats }) => stats.map(({ label, value }) => `${label} ${value}`));

test('reads an item the way a player sees it', () => {
  expect(parsed(healingRite())).toEqual([
    {
      id: 1710079648,
      slug: 'healing-rite',
      name: 'Healing Rite',
      price: 800,
      kind: 'vitality',
      description: 'Slowly heals you or a teammate. Taking damage stops it.',
      stats: [
        { label: 'Total healing', value: '300' },
        { label: 'Sprint speed', value: '+2m' },
        { label: 'Regen duration', value: '20s' },
        { label: 'Range', value: '30m' },
      ],
      buildsFrom: [],
      pressToUse: true,
      cooldownSeconds: 70,
      icon: icon('vitality/healing_rite'),
    },
  ]);
});

test('shows the official text once the game describes the item differently', () => {
  const [item] = parsed(healingRite(HEALING_RITE_TEXT.replace('Can be self-cast.', 'Cannot be self-cast.')));
  expect(item?.description).toBe(
    'Grant Regen and Sprint Speed to the target. Gets dispelled if you take damage from enemy players or objectives. Cannot be self-cast.',
  );
});

test('describes a new item without official text by what it changes', () => {
  const [item] = parsed(
    shopItem({
      properties: { BonusFireRate: { value: '9', label: 'Fire Rate' }, Vs: { value: '5', label: 'Weapon Damage vs. NPCs' } },
      tooltip_sections: [{ section_type: 'innate', section_attributes: [{ properties: ['BonusFireRate', 'Vs'] }] }],
    }),
  );
  expect(item?.description).toBe('Changes fire rate and gun damage vs. creatures.');
});

test('leaves out everything that is not in the normal shop', () => {
  const names = parsed(
    { type: 'ability', class_name: 'ability_dash', name: 'Dash' },
    shopItem({ name: 'Shrink Ray', cost: 9999, shop_image_webp: icon('brawl/shrink_ray') }),
    shopItem({ name: 'Snow Boots', shop_image_webp: icon('seasonal/christmas/snow_boots') }),
    shopItem({ name: 'Silencer', disabled: true }),
    shopItem({ name: 'Old Item', shopable: false }),
    shopItem({ name: 'upgrade_unnamed', class_name: 'upgrade_unnamed' }),
    shopItem({ name: 'Grit', disabled: false }),
  ).map(({ name }) => name);
  expect(names).toEqual(['Grit']);
});

test('sorts by price and name, and links parts that are in the shop', () => {
  const items = parsed(
    shopItem({ class_name: 'c', name: "Diviner's Kevlar", cost: 6400, component_items: ['a', 'upgrade_removed'] }),
    shopItem({ class_name: 'b', name: 'Grit', cost: 1250 }),
    shopItem({ class_name: 'a', name: 'Cold Front', cost: 1250 }),
  );
  expect(items.map(({ slug, price, buildsFrom }) => ({ slug, price, buildsFrom }))).toEqual([
    { slug: 'cold-front', price: 1250, buildsFrom: [] },
    { slug: 'grit', price: 1250, buildsFrom: [] },
    { slug: 'diviners-kevlar', price: 6400, buildsFrom: ['cold-front'] },
  ]);
});

test('tells what weakens the enemy from what weakens you', () => {
  const slow = { value: '48', label: 'Move Speed', prefix: '-', postfix: '%', usage_flags: ['ConditionallyApplied'] };
  const resist = { value: '-8', label: 'Bullet Resist', prefix: '{s:sign}', postfix: '%' };
  const penalty = { value: '-25', label: 'Damage Penalty', postfix: '%', negative_attribute: true };
  const reload = { value: '-10', label: 'Reload Time', postfix: '%', usage_flags: ['IntrinsicallyProvidedInAbility'] };
  const heavy = { value: '-0.5m', label: 'Move Speed', prefix: '{s:sign}', postfix: ' m' };
  expect(
    statsOf({
      properties: { slow, resist, penalty, reload, heavy },
      sections: [
        ['active', ['slow', 'resist', 'penalty', 'reload']],
        ['innate', ['heavy']],
      ],
    }),
  ).toEqual(['Enemy move speed -48%', 'Enemy bullet resist -8%', 'Damage penalty -25%', 'Reload time -10%', 'Move speed -0.5m']);
});

test('gives a bonus its plus sign, and leaves out stats that are empty or zero', () => {
  const fireRate = { value: '34', label: 'Fire Rate', postfix: '%', provided_property_type: 'MODIFIER_VALUE_FIRE_RATE' };
  const shield = { value: '200', label: 'Barrier', provided_property_type: 'MODIFIER_VALUE_BARRIER_HEALTH' };
  const zero = { value: '0', label: 'Weapon Damage', prefix: '{s:sign}', postfix: '%' };
  const empty = { label: 'Damage' };
  expect(
    statsOf({ properties: { fireRate, shield, zero, empty }, sections: [['active', ['fireRate', 'shield', 'zero', 'empty', 'gone']]] }),
  ).toEqual(['Fire rate +34%', 'Shield 200']);
});

test('tells two stats with the same name apart', () => {
  const always = { value: 10, label: 'Fire Rate', prefix: '{s:sign}', postfix: '%' };
  const whenUsed = { value: 32.5, label: 'Fire Rate', prefix: '{s:sign}', postfix: '%' };
  expect(
    statsOf({ properties: { always, whenUsed }, sections: [['innate', ['always']], ['active', ['whenUsed']]] }),
  ).toEqual(['Fire rate +10%', 'Fire rate when used +32.5%']);
});

test('shows how long a stun lasts even when the game only names the effect', () => {
  const StunDuration = { value: '0.5', label: 'Stun Duration', postfix: 's' };
  expect(statsOf({ properties: { StunDuration }, sections: [['active', ['StatusEffectStun']]] })).toEqual(['Stun duration 0.5s']);
});

test('rejects an answer that is broken or far too short', () => {
  expect(() => parseItems([healingRite()])).toThrow('only 1 shop items');
  expect(() => parseItems({ error: 'busy' })).toThrow();
  expect(() => parsed(shopItem({ cost: null }))).toThrow();
  expect(() => parseHeroes([])).toThrow('only 0 heroes');
});

test('lists the heroes players can pick, by name', () => {
  const hero = (name: string, details: object = {}) => ({
    id: 18,
    name,
    player_selectable: true,
    disabled: false,
    images: {
      icon_hero_card_webp: 'https://assets-bucket.deadlock-api.com/card.webp',
      name_image: 'https://assets-bucket.deadlock-api.com/name.svg',
    },
    ...details,
  });
  const others = Array.from({ length: 30 }, (_, index) => hero(`Z${index}`));
  const heroes = parseHeroes([
    ...others,
    hero('Mo & Krill', { in_development: true }),
    hero('Abrams'),
    hero('Fathom', { player_selectable: false }),
    hero('Boho', { disabled: true }),
    { name: 'Dummy', player_selectable: false },
  ]).filter(({ name }) => !name.startsWith('Z'));
  expect(heroes.map(({ slug }) => slug)).toEqual(['abrams', 'mo-and-krill']);
  expect(heroes[0]?.portrait).toBe('https://assets-bucket.deadlock-api.com/card.webp');
});
