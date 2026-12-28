import type { BoostTrigger, Reach, Stat } from '../model';
import { toNumber } from './amounts';
import { isSameName, propertiesOf, type NamedProperty, type Source } from './source';
import type { WrittenBoost } from './rules-schema';

interface Meaning {
  stats: readonly Stat[];
  to?: 'enemy';
  lowers?: true;
  isBetterLower?: true;
  trigger?: BoostTrigger;
  reach?: { is: Reach['is']; type: string };
}

const GAME_PREFIX = 'MODIFIER_VALUE_';

const MEANINGS: ReadonlyMap<string, Meaning> = new Map<string, Meaning>([
  ['WEAPON_DAMAGE_INCREASE', { stats: ['gunDamage'] }],
  ['BULLET_DAMAGE_TAKEN_INCREASE', { stats: ['gunDamage'] }],
  [
    'CLOSE_RANGE_WEAPON_DAMAGE_INCREASE',
    { stats: ['closeGunDamage'], trigger: 'closeRange', reach: { is: 'within', type: 'BONUS_WEAPON_DAMAGE_CLOSE_RANGE_MAX_RANGE' } },
  ],
  [
    'LONG_RANGE_BULLET_DAMAGE_INCREASE',
    { stats: ['farGunDamage'], trigger: 'farRange', reach: { is: 'beyond', type: 'BONUS_BULLET_DAMAGE_LONG_RANGE_MIN_RANGE' } },
  ],
  ['FLAT_BULLET_DAMAGE_POST_SCALE', { stats: ['gunDamagePerBullet'] }],
  ['FIRE_RATE', { stats: ['fireRate'] }],
  ['FIRE_RATE_SLOW', { stats: ['fireRate'], to: 'enemy', lowers: true }],
  ['AMMO_CLIP_SIZE', { stats: ['ammoFlat'] }],
  ['AMMO_CLIP_SIZE_PERCENT', { stats: ['ammo'] }],
  ['RELOAD_SPEED', { stats: ['reload'], isBetterLower: true }],
  ['BONUS_ATTACK_RANGE_PERCENT', { stats: ['falloffRange'] }],
  ['TECH_POWER', { stats: ['spirit'] }],
  ['TECH_POWER_PERCENT', { stats: ['spiritPercent'] }],
  ['TECH_DAMAGE_MULTIPLIER', { stats: ['spiritDamage'] }],
  ['ALL_DAMAGE_MULTIPLIER', { stats: ['allDamage'] }],
  ['OUTGOING_DAMAGE_PERCENTAGE_CHANGE', { stats: ['allDamage'], to: 'enemy' }],
  ['ALL_DAMAGE_TAKEN_INCREASE', { stats: ['damageTaken'], to: 'enemy' }],
  ['ALL_DAMAGE_TAKEN_REDUCTION', { stats: ['damageTaken'], lowers: true }],
  ['MELEE_DAMAGE_INCREASE', { stats: ['meleeDamage'] }],
  ['HEALTH_MAX', { stats: ['health'] }],
  ['HEALTH_MAX_PERCENT', { stats: ['healthPercent'] }],
  ['BASE_HEALTH_PERCENT', { stats: ['baseHealthPercent'] }],
  ['BARRIER_HEALTH', { stats: ['shield'] }],
  ['BULLET_ARMOR_DAMAGE_RESIST', { stats: ['bulletResist'] }],
  ['TECH_RESIST', { stats: ['spiritResist'] }],
  ['MELEE_RESIST', { stats: ['meleeResist'] }],
  ['BULLET_AND_MELEE_RESIST_REDUCTION', { stats: ['bulletResist', 'meleeResist'], to: 'enemy', lowers: true }],
  ['TECH_RESIST_REDUCTION', { stats: ['spiritResist'], to: 'enemy', lowers: true }],
  ['MELEE_RESIST_REDUCTION', { stats: ['meleeResist'], to: 'enemy', lowers: true }],
  ['BONUS_ABILITY_DURATION_PERCENTAGE', { stats: ['abilityDuration'] }],
]);

const DEFENSIVE: ReadonlySet<Stat> = new Set([
  'health',
  'healthPercent',
  'baseHealthPercent',
  'bulletResist',
  'spiritResist',
  'meleeResist',
  'shield',
  'damageTaken',
]);

const typeOf = ({ provided_property_type }: NamedProperty['property']): string => (provided_property_type ?? '').replace(GAME_PREFIX, '');

const meaningOf = (property: NamedProperty['property']): Meaning | undefined => MEANINGS.get(typeOf(property));

function reachOf({ from, reach }: { from: Source; reach: Meaning['reach'] }): WrittenBoost['reach'] {
  const limit = reach && propertiesOf(from).find(({ property }) => typeOf(property) === reach.type);
  return limit && { is: reach.is, metres: limit.name };
}

const isConditional = ({ property }: NamedProperty): boolean =>
  property.usage_flags.some((flag) => flag.startsWith('Conditionally'));

export function readAlwaysOn(found: NamedProperty): WrittenBoost[] {
  const meaning = meaningOf(found.property);
  if (!meaning || meaning.to || meaning.trigger || isConditional(found) || toNumber(found.property.value) === 0) return [];
  return meaning.stats.map((stat) => ({
    stat,
    amount: found.name,
    trigger: 'always',
    isOnByDefault: { attacking: true, defending: true },
  }));
}

const firstUpgradeOf = ({ from, name }: { from: Source; name: string }) =>
  ([1, 2, 3] as const).flatMap((tier) =>
    (from.upgrades[tier - 1]?.property_upgrades ?? [])
      .filter((change) => isSameName(change.name, name))
      .map((change) => ({ tier, by: toNumber(change.bonus) })),
  )[0];

export function strengthOf({ from, found }: { from: Source; found: NamedProperty }) {
  const base = toNumber(found.property.value);
  const upgrade = firstUpgradeOf({ from, name: found.name });
  return base === 0 && upgrade ? { value: upgrade.by, fromTier: upgrade.tier } : { value: base };
}

export function readConditional({ from, found, when, isPassive }: {
  from: Source;
  found: NamedProperty;
  when: string | null;
  isPassive: boolean;
}): WrittenBoost[] {
  const meaning = meaningOf(found.property);
  const { value, fromTier } = strengthOf({ from, found });
  if (!meaning || value === 0) return [];
  const isCurse = value < 0 && !meaning.lowers && !meaning.isBetterLower && !found.property.negative_attribute;
  const reach = reachOf({ from, reach: meaning.reach });
  const isForEnemy = meaning.to === 'enemy' || isCurse || found.property.usage_flags.includes('ConditionallyEnemyApplied');
  return meaning.stats.map((stat) => ({
    stat,
    amount: meaning.lowers && value > 0 ? { property: found.name, times: -1 } : found.name,
    to: isForEnemy ? 'enemy' : 'self',
    trigger: meaning.trigger ?? 'switch',
    when,
    isOnByDefault: {
      attacking: isForEnemy || isPassive || !DEFENSIVE.has(stat),
      defending: isPassive && !isForEnemy,
    },
    ...(fromTier && { fromTier }),
    ...(reach && { reach }),
  }));
}
