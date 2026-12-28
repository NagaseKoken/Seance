import type { AbilityRules, Gun, HeroRules, Hit, ItemRules, Rules } from '@/damage/model';

const GUN: Gun = {
  label: 'Gun',
  damage: 10,
  damagePerBoon: 0,
  damagePerSpirit: 0,
  pellets: 1,
  pelletsOnOneTarget: 1,
  secondsBetweenShots: 0.2,
  burst: null,
  magazine: 20,
  magazinePerSpirit: 0,
  ammoPerShot: 1,
  reloadSeconds: 2,
  reloadsOneByOne: null,
  headshotMultiplier: 1.5,
  range: null,
  falloff: { startMetres: 18, endMetres: 60, endShare: 0.1, stopsAtEnd: false },
};

const hit = (id: string): Hit => ({
  id,
  label: id,
  type: 'spirit',
  trigger: 'cast',
  flat: { base: 100 },
  when: null,
  isOnByDefault: true,
});

const ability = ({ id, hits }: { id: number; hits: readonly Hit[] }): AbilityRules => ({
  id,
  name: `Ability ${id}`,
  icon: '',
  isPassive: false,
  hasCharges: false,
  upgrades: ['one', 'two', 'three'],
  hits,
  boosts: [],
  counters: [],
  trust: 'checked',
  note: null,
});

const hero = ({ id, slug }: { id: number; slug: string }): HeroRules => ({
  id,
  slug,
  name: slug,
  portrait: '',
  lettering: '',
  health: 1000,
  lightMelee: 50,
  heavyMelee: 100,
  headshotBonusTaken: 1,
  innate: { bulletResist: 0, spiritResist: 0 },
  perBoon: { health: 0, melee: 0, spirit: 0, bulletResist: 0, spiritResist: 0 },
  perSpirit: { bulletResist: 0, spiritResist: 0, fireRate: 0, heavyMelee: 0 },
  guns: [GUN],
  abilities: [
    ability({ id: id + 1, hits: [hit('burst')] }),
    ability({ id: id + 2, hits: [] }),
    ability({ id: id + 3, hits: [{ ...hit('burn'), overTime: { seconds: { base: 5 }, every: 1, isPerSecond: false } }] }),
    ability({ id: id + 4, hits: [hit('ultimate')] }),
  ],
});

const item = ({ id, slug, hits = [] }: { id: number; slug: string; hits?: readonly Hit[] }): ItemRules => ({
  id,
  slug,
  name: slug,
  kind: 'weapon',
  price: 800,
  description: '',
  icon: '',
  hits,
  boosts: [],
  counters: [],
  trust: 'checked',
});

export const PLAIN_ITEM = 5000;
export const CAST_ITEM = 6000;
export const OTHER_ITEM = 7000;

export const testRules: Rules = {
  heroes: [hero({ id: 100, slug: 'abrams' }), hero({ id: 200, slug: 'vindicta' }), hero({ id: 300, slug: 'haze' })],
  items: [
    item({ id: PLAIN_ITEM, slug: 'extra-health' }),
    item({ id: CAST_ITEM, slug: 'cold-front', hits: [hit('cold')] }),
    item({ id: OTHER_ITEM, slug: 'extra-spirit' }),
  ],
  soulsForLevel: Array.from({ length: 36 }, (_, index) => index * 1000),
  investment: { weapon: [], vitality: [], spirit: [] },
};
