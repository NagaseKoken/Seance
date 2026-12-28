import type { AbilityIndex, AbilityRules, DamageType, HeroRules, ItemRules, Rules, Tier } from './model';

export type Upgrades = readonly [0 | Tier, 0 | Tier, 0 | Tier, 0 | Tier];

export interface Loadout {
  hero: string;
  level: number;
  items: readonly number[];
  upgrades: Upgrades;
  switches: Readonly<Record<string, boolean>>;
  counts: Readonly<Record<string, number>>;
}

export type Role = 'attacking' | 'defending';

export type Step =
  | { kind: 'gun'; gun: number; bullets: number; headshots: number }
  | { kind: 'ability'; ability: AbilityIndex; times: number; seconds: number | null }
  | { kind: 'melee'; swing: 'light' | 'heavy'; times: number }
  | { kind: 'item'; item: number; times: number };

export interface FightSetup {
  rules: Rules;
  me: Loadout;
  enemy: Loadout;
  steps: readonly Step[];
  distance: number;
}

export interface DamagePart {
  label: string;
  type: DamageType;
  damage: number;
  count: number;
}

export interface ShotFacts {
  base: number;
  pellets: number;
  gunDamagePercent: number;
  distanceShare: number;
  headshotMultiplier: number | null;
  reloads: number;
}

export interface FightRow {
  step: Step;
  total: number;
  byType: Readonly<Record<DamageType, number>>;
  parts: readonly DamagePart[];
  healthAfter: number;
  spiritPower: number;
  resistPercent: { bullet: number; spirit: number; melee: number };
  shot: ShotFacts | null;
}

export interface SideStats {
  health: number;
  shield: number;
  gunDamagePercent: number;
  spiritPower: number;
  fireRatePercent: number;
  damagePerBullet: number;
  pellets: number;
  magazine: number;
  heavyMelee: number;
  resistPercent: { bullet: number; spirit: number; melee: number };
}

export interface Fight {
  rows: readonly FightRow[];
  total: number;
  maxHealth: number;
  shield: number;
  healthLeft: number;
  shieldLeft: number;
  overkill: number;
  kill: { row: number; seconds: number; bullets: number } | null;
  me: SideStats;
  enemy: SideStats;
}

export interface Switch {
  key: string;
  name: string;
  when: string;
  isOn: boolean;
}

export interface CounterControl {
  key: string;
  label: string;
  count: number;
  max: number | null;
  gives: { stat: string; amount: number } | null;
  usedBy: string;
}

export interface StepOption {
  step: Step;
  name: string;
}

export interface ItemGain {
  item: ItemRules;
  gain: number;
}

export interface HeroOutcome {
  hero: HeroRules;
  fight: Fight;
}

export interface GunAlone {
  bodyDamage: number;
  headDamage: number | null;
  shotsPerSecond: number;
  distanceShare: number;
  headshotShare: number;
  kill: { bullets: number; seconds: number } | null;
}

export interface Engine {
  simulate: (setup: FightSetup) => Fight;
  switchesOf: (input: { rules: Rules; loadout: Loadout; role: Role; steps: readonly Step[] }) => Switch[];
  hitSwitchesOf: (input: { setup: FightSetup; row: FightRow }) => Switch[];
  countersOf: (input: { rules: Rules; loadout: Loadout; role: Role }) => CounterControl[];
  stepOptions: (input: { rules: Rules; loadout: Loadout }) => StepOption[];
  stepName: (input: { rules: Rules; hero: string; step: Step }) => string;
  secondsLimit: (input: { rules: Rules; loadout: Loadout; step: Step }) => number | null;
  helpsLaterHits: (input: { ability: AbilityRules; level: Upgrades[number] }) => boolean;
  suggestAttack: (input: { rules: Rules; hero: string; upgrades: Upgrades }) => Step[];
  rankItems: (input: { setup: FightSetup; side: 'me' | 'enemy'; slot: number }) => ItemGain[];
  rankHeroes: (input: { setup: FightSetup; keepsItems: boolean }) => HeroOutcome[];
  gunAlone: (setup: FightSetup) => GunAlone;
  doubtsIn: (setup: FightSetup) => { unsure: string[]; automatic: string[] };
}
