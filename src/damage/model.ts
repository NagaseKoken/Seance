import type { Kind } from '@/catalog/schema';

export type Tier = 1 | 2 | 3;
export type DamageType = 'gun' | 'spirit' | 'melee' | 'pure';
export type Resist = 'bulletResist' | 'spiritResist' | 'meleeResist';

export const STATS = [
  'gunDamage',
  'closeGunDamage',
  'farGunDamage',
  'gunDamagePerBullet',
  'spiritDamagePerBullet',
  'fireRate',
  'ammo',
  'ammoFlat',
  'reload',
  'falloffRange',
  'armorPierce',
  'spirit',
  'spiritPercent',
  'spiritDamage',
  'allDamage',
  'damageTaken',
  'meleeDamage',
  'health',
  'healthPercent',
  'baseHealthPercent',
  'bulletResist',
  'spiritResist',
  'meleeResist',
  'shield',
  'shieldOfMaxHealth',
  'abilityDuration',
] as const;

export type Stat = (typeof STATS)[number];

export type Scaling =
  | 'spirit'
  | 'lightMelee'
  | 'heavyMelee'
  | 'gunDamage'
  | 'boons'
  | 'boonsThenGunDamage'
  | 'abilityDuration';

export interface TierChange {
  tier: Tier;
  change: 'add' | 'addToScale' | 'multiplyScale' | 'addPercent';
  by: number;
}

export interface Amount {
  base: number;
  scale?: { with: Scaling; by: number };
  upgrades?: readonly TierChange[];
}

export type Factor = { kind: 'times' | 'percent' | 'percentOfBullet'; amount: Amount };

export interface Reach {
  is: 'within' | 'beyond';
  metres: Amount;
}

export interface Ramp {
  seconds: Amount;
  fromPercent: Amount;
  toPercent: Amount;
}

export const HIT_TRIGGERS = [
  'cast',
  'bullet',
  'headshot',
  'melee',
  'bigAbilityHit',
  'chosenAbility',
  'ultimate',
  'spiritDamageDealt',
  'bulletBuildUp',
] as const;

export type HitTrigger = (typeof HIT_TRIGGERS)[number];

export interface Hit {
  id: string;
  label: string;
  type: DamageType;
  trigger: HitTrigger;
  flat?: Amount;
  healthShare?: { percent: Amount; of: 'current' | 'max' | 'missing' };
  factor?: Factor;
  times?: Amount;
  skipsFirst?: boolean;
  overTime?: { seconds: Amount; every: number; isPerSecond: boolean; ramp?: Ramp };
  when: string | null;
  isOnByDefault: boolean;
  needsEnemyUnderHalfHealth?: boolean;
  counter?: string;
  fromTier?: Tier;
  cooldown?: Amount;
  chancePercent?: Amount;
  threshold?: Amount;
  usesBaseBullet?: boolean;
  onEveryBullet?: boolean;
  reach?: Reach;
  cannotKill?: boolean;
}

export const BOOST_TRIGGERS = [
  'always',
  'switch',
  'bullet',
  'headshot',
  'melee',
  'nextHeavyMelee',
  'spiritDamageDealt',
  'ultimate',
  'chosenAbility',
  'closeRange',
  'farRange',
  'enemyAboveHalfHealth',
] as const;

export type BoostTrigger = (typeof BOOST_TRIGGERS)[number];

export const SCOPES = ['everything', 'ultimate', 'chargedAbility', 'nextAbility', 'chosenAbility'] as const;

export type Scope = (typeof SCOPES)[number];

export interface Boost {
  stat: Stat;
  amount: Amount;
  to: 'self' | 'enemy';
  trigger: BoostTrigger;
  scope: Scope;
  when: string | null;
  isOnByDefault: { attacking: boolean; defending: boolean };
  factor?: Factor;
  counter?: string;
  fromTier?: Tier;
  reach?: Reach;
}

export interface Counter {
  id: string;
  label: string;
  max: Amount | null;
  start: number;
  gives?: { stat: Stat; amount: Amount; to: 'self' | 'enemy' };
  fromTier?: Tier;
}

export type Trust = 'checked' | 'unsure' | 'automatic' | 'changed';

export interface Source {
  name: string;
  icon: string;
  hits: readonly Hit[];
  boosts: readonly Boost[];
  counters: readonly Counter[];
  trust: Trust;
}

export interface AbilityRules extends Source {
  id: number;
  note: string | null;
  isPassive: boolean;
  hasCharges: boolean;
  upgrades: readonly [string, string, string];
}

export interface ItemRules extends Source {
  id: number;
  slug: string;
  kind: Kind;
  price: number;
  description: string;
}

export interface Gun {
  label: string;
  damage: number;
  damagePerBoon: number;
  damagePerSpirit: number;
  pellets: number;
  pelletsOnOneTarget: number;
  secondsBetweenShots: number;
  burst: { shots: number; secondsBetween: number } | null;
  magazine: number;
  magazinePerSpirit: number;
  ammoPerShot: number;
  reloadSeconds: number;
  reloadsOneByOne: { firstDelay: number } | null;
  headshotMultiplier: number | null;
  range: { metres: number; perBoon: number } | null;
  falloff: { startMetres: number; endMetres: number; endShare: number; stopsAtEnd: boolean };
}

export type FourAbilities = readonly [AbilityRules, AbilityRules, AbilityRules, AbilityRules];
export type AbilityIndex = 0 | 1 | 2 | 3;

export interface HeroRules {
  id: number;
  slug: string;
  name: string;
  portrait: string;
  lettering: string;
  health: number;
  lightMelee: number;
  heavyMelee: number;
  headshotBonusTaken: number;
  innate: { bulletResist: number; spiritResist: number };
  perBoon: { health: number; melee: number; spirit: number; bulletResist: number; spiritResist: number };
  perSpirit: { bulletResist: number; spiritResist: number; fireRate: number; heavyMelee: number };
  guns: readonly [Gun, ...Gun[]];
  abilities: FourAbilities;
}

export interface Rules {
  heroes: readonly HeroRules[];
  items: readonly ItemRules[];
  soulsForLevel: readonly number[];
  investment: Readonly<Record<Kind, readonly { souls: number; bonus: number }[]>>;
}
