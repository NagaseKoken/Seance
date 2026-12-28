import type { FightSetup, Loadout, Step } from '@/damage/fight';
import type { AbilityRules, Boost, Gun, HeroRules, Hit, ItemRules, Rules } from '@/damage/model';

export const gun = (changes: Partial<Gun> = {}): Gun => ({
  label: 'Gun',
  damage: 10,
  damagePerBoon: 0,
  damagePerSpirit: 0,
  pellets: 1,
  pelletsOnOneTarget: 1,
  secondsBetweenShots: 0.5,
  burst: null,
  magazine: 10,
  magazinePerSpirit: 0,
  ammoPerShot: 1,
  reloadSeconds: 2,
  reloadsOneByOne: null,
  headshotMultiplier: 1.5,
  range: null,
  falloff: { startMetres: 20, endMetres: 60, endShare: 0.1, stopsAtEnd: false },
  ...changes,
});

const source = { icon: '', hits: [], boosts: [], counters: [], trust: 'checked', note: null } as const;

export const ability = (id: number, changes: Partial<AbilityRules> = {}): AbilityRules => ({
  ...source,
  id,
  name: `Ability ${id}`,
  isPassive: false,
  hasCharges: false,
  upgrades: ['', '', ''],
  ...changes,
});

export const hero = (changes: Partial<HeroRules> = {}): HeroRules => ({
  id: 1,
  slug: 'shooter',
  name: 'Shooter',
  portrait: '',
  lettering: '',
  health: 1000,
  lightMelee: 50,
  heavyMelee: 100,
  headshotBonusTaken: 1,
  innate: { bulletResist: 0, spiritResist: 0 },
  perBoon: { health: 0, melee: 0, spirit: 0, bulletResist: 0, spiritResist: 0 },
  perSpirit: { bulletResist: 0, spiritResist: 0, fireRate: 0, heavyMelee: 0 },
  guns: [gun()],
  abilities: [ability(11), ability(12), ability(13), ability(14)],
  ...changes,
});

export const item = (id: number, changes: Partial<ItemRules> = {}): ItemRules => ({
  ...source,
  id,
  slug: `item-${id}`,
  name: `Item ${id}`,
  kind: 'weapon',
  price: 0,
  description: '',
  ...changes,
});

export const hit = (changes: Partial<Hit> = {}): Hit => ({
  id: 'hit',
  label: 'Hit',
  type: 'spirit',
  trigger: 'cast',
  when: null,
  isOnByDefault: true,
  ...changes,
});

export const boost = (stat: Boost['stat'], base: number, changes: Partial<Boost> = {}): Boost => ({
  stat,
  amount: { base },
  to: 'self',
  trigger: 'always',
  scope: 'everything',
  when: null,
  isOnByDefault: { attacking: true, defending: true },
  ...changes,
});

export const shots = (bullets: number, headshots = 0): Step => ({ kind: 'gun', gun: 0, bullets, headshots });
export const cast = (index: 0 | 1 | 2 | 3, times = 1): Step => ({ kind: 'ability', ability: index, times, seconds: null });
export const press = (id: number): Step => ({ kind: 'item', item: id, times: 1 });
export const swing = (kind: 'light' | 'heavy', times = 1): Step => ({ kind: 'melee', swing: kind, times });

export const loadout = (changes: Partial<Loadout> = {}): Loadout => ({
  hero: 'shooter',
  level: 1,
  items: [],
  upgrades: [0, 0, 0, 0],
  switches: {},
  counts: {},
  ...changes,
});

const NO_INVESTMENT: Rules['investment'] = { weapon: [], vitality: [], spirit: [] };

export function setup({
  shooter = {},
  target = {},
  items = [],
  investment = NO_INVESTMENT,
  me = {},
  enemy = {},
  steps = [shots(1)],
  distance = 5,
}: {
  shooter?: Partial<HeroRules>;
  target?: Partial<HeroRules>;
  items?: readonly ItemRules[];
  investment?: Rules['investment'];
  me?: Partial<Loadout>;
  enemy?: Partial<Loadout>;
  steps?: readonly Step[];
  distance?: number;
}): FightSetup {
  return {
    rules: {
      heroes: [hero(shooter), hero({ id: 2, slug: 'target', name: 'Target', ...target })],
      items,
      soulsForLevel: [0],
      investment,
    },
    me: loadout(me),
    enemy: loadout({ hero: 'target', ...enemy }),
    steps,
    distance,
  };
}
