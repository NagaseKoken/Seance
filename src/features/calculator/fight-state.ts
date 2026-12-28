import type { Kind } from '@/catalog/schema';
import { keepItemKeys, stepOptions, suggestAttack } from '@/damage/engine';
import type { FightSetup, Loadout, Step, Upgrades } from '@/damage/fight';
import type { AbilityIndex, HeroRules, Rules, Tier } from '@/damage/model';

export const ITEM_SLOTS = 12;
export const FARTHEST_METRES = 70;
export const MOST = { bullets: 200, times: 20, steps: 40 } as const;
const LONGEST_FIRST_DISTANCE = 25;
const TIER_BELOW = { 1: 0, 2: 1, 3: 2 } as const satisfies Record<Tier, 0 | Tier>;

export type Side = 'me' | 'enemy';
export type SavedFight = Omit<FightSetup, 'rules'>;

export interface AttackStep {
  key: number;
  step: Step;
}

export interface Shop {
  side: Side;
  slot: number;
  query: string;
}

export interface Calculator {
  me: Loadout;
  enemy: Loadout;
  steps: readonly AttackStep[];
  nextKey: number;
  distance: number;
  openStep: number | null;
  shop: Shop | null;
  shelf: Kind;
}

export type Action =
  | { type: 'restore'; fight: SavedFight }
  | { type: 'chooseHero'; side: Side; hero: string }
  | { type: 'swapSides' }
  | { type: 'setLevel'; side: Side; level: number }
  | { type: 'pressUpgrade'; side: Side; ability: AbilityIndex; tier: Tier }
  | { type: 'setSwitch'; side: Side; key: string; isOn: boolean }
  | { type: 'setCount'; side: Side; key: string; count: number; max: number | null }
  | { type: 'addStep'; step: Step }
  | { type: 'changeStep'; key: number; step: Step }
  | { type: 'moveStepEarlier'; key: number }
  | { type: 'removeStep'; key: number }
  | { type: 'toggleStep'; key: number }
  | { type: 'setDistance'; metres: number }
  | { type: 'openShop'; side: Side; slot: number }
  | { type: 'closeShop' }
  | { type: 'showShelf'; kind: Kind }
  | { type: 'searchShop'; query: string }
  | { type: 'buyItem'; item: number }
  | { type: 'removeItem' };

const between = (value: number, { min, max }: { min: number; max: number }) => Math.max(min, Math.min(max, value));

export const findHeroRules = (rules: Rules, slug: string): HeroRules | undefined =>
  rules.heroes.find((hero) => hero.slug === slug);

function withUpgrade({
  upgrades: [first, second, third, fourth],
  ability,
  tier,
}: {
  upgrades: Upgrades;
  ability: AbilityIndex;
  tier: 0 | Tier;
}): Upgrades {
  return [
    ability === 0 ? tier : first,
    ability === 1 ? tier : second,
    ability === 2 ? tier : third,
    ability === 3 ? tier : fourth,
  ];
}

function numberSteps(steps: readonly Step[], firstKey: number): Pick<Calculator, 'steps' | 'nextKey'> {
  return {
    steps: steps.map((step, index) => ({ key: firstKey + index, step })),
    nextKey: firstKey + steps.length,
  };
}

export function startFrom(fight: SavedFight): Calculator {
  const numbered = numberSteps(fight.steps, 0);
  return {
    me: fight.me,
    enemy: fight.enemy,
    ...numbered,
    distance: fight.distance,
    openStep: numbered.steps.find(({ step }) => step.kind === 'gun')?.key ?? null,
    shop: null,
    shelf: 'weapon',
  };
}

function attackAnew({ rules, me, state }: { rules: Rules; me: Loadout; state: Calculator }) {
  const start = findHeroRules(rules, me.hero)?.guns[0].falloff.startMetres ?? LONGEST_FIRST_DISTANCE;
  return {
    ...numberSteps(suggestAttack({ rules, hero: me.hero, upgrades: me.upgrades }), state.nextKey),
    distance: between(Math.round(start), { min: 1, max: LONGEST_FIRST_DISTANCE }),
    openStep: null,
  };
}

const withoutMissingItems = (steps: readonly AttackStep[], { items }: Loadout) =>
  steps.filter(({ step }) => step.kind !== 'item' || items.includes(step.item));

function buyItem({ rules, state, shop, item }: { rules: Rules; state: Calculator; shop: Shop; item: number }): Calculator {
  const loadout = state[shop.side];
  if (loadout.items.includes(item)) return state;
  const isNewSlot = shop.slot >= loadout.items.length;
  if (isNewSlot && loadout.items.length >= ITEM_SLOTS) return state;
  const items = isNewSlot ? [...loadout.items, item] : loadout.items.with(shop.slot, item);
  const buyer = { ...loadout, items };
  const isLastFilled = shop.slot >= items.length - 1;
  const slot = isLastFilled ? Math.min(items.length, ITEM_SLOTS - 1) : shop.slot;
  const bought = { ...state, [shop.side]: buyer, shop: { ...shop, slot, query: '' } };
  if (shop.side === 'enemy') return bought;
  const use = stepOptions({ rules, loadout: buyer }).find(({ step }) => step.kind === 'item' && step.item === item);
  const steps = withoutMissingItems(state.steps, buyer);
  if (!use || steps.length >= MOST.steps) return { ...bought, steps };
  return { ...bought, steps: [...steps, { key: state.nextKey, step: use.step }], nextKey: state.nextKey + 1 };
}

export function reduce({ rules, state, action }: { rules: Rules; state: Calculator; action: Action }): Calculator {
  switch (action.type) {
    case 'restore':
      return startFrom(action.fight);
    case 'chooseHero': {
      const { switches, counts, ...kept } = state[action.side];
      if (kept.hero === action.hero) return state;
      const loadout = { ...kept, hero: action.hero, switches: keepItemKeys(switches), counts: keepItemKeys(counts) };
      const changed = { ...state, [action.side]: loadout };
      return action.side === 'me' ? { ...changed, ...attackAnew({ rules, me: loadout, state }) } : changed;
    }
    case 'swapSides':
      return {
        ...state,
        me: state.enemy,
        enemy: state.me,
        ...attackAnew({ rules, me: state.enemy, state }),
        shop: null,
      };
    case 'setLevel': {
      const level = between(action.level, { min: 1, max: rules.soulsForLevel.length });
      return { ...state, [action.side]: { ...state[action.side], level } };
    }
    case 'pressUpgrade': {
      const { upgrades } = state[action.side];
      const isTopOne = upgrades[action.ability] === action.tier;
      const tier = isTopOne ? TIER_BELOW[action.tier] : action.tier;
      return { ...state, [action.side]: { ...state[action.side], upgrades: withUpgrade({ upgrades, ability: action.ability, tier }) } };
    }
    case 'setSwitch': {
      const loadout = state[action.side];
      const switches = { ...loadout.switches, [action.key]: action.isOn };
      return { ...state, [action.side]: { ...loadout, switches } };
    }
    case 'setCount': {
      const loadout = state[action.side];
      const count = between(action.count, { min: 0, max: action.max ?? Number.MAX_SAFE_INTEGER });
      return { ...state, [action.side]: { ...loadout, counts: { ...loadout.counts, [action.key]: count } } };
    }
    case 'addStep':
      if (state.steps.length >= MOST.steps) return state;
      return {
        ...state,
        steps: [...state.steps, { key: state.nextKey, step: action.step }],
        nextKey: state.nextKey + 1,
        openStep: null,
      };
    case 'changeStep':
      return {
        ...state,
        steps: state.steps.map((entry) => (entry.key === action.key ? { ...entry, step: action.step } : entry)),
      };
    case 'moveStepEarlier': {
      const index = state.steps.findIndex(({ key }) => key === action.key);
      const moved = state.steps[index];
      const before = state.steps[index - 1];
      if (!moved || !before) return state;
      return { ...state, steps: state.steps.with(index - 1, moved).with(index, before) };
    }
    case 'removeStep':
      return { ...state, steps: state.steps.filter(({ key }) => key !== action.key) };
    case 'toggleStep':
      return { ...state, openStep: state.openStep === action.key ? null : action.key };
    case 'setDistance':
      return { ...state, distance: between(action.metres, { min: 1, max: FARTHEST_METRES }) };
    case 'openShop': {
      const { items } = state[action.side];
      const held = rules.items.find(({ id }) => id === items[action.slot]);
      return {
        ...state,
        shop: { side: action.side, slot: Math.min(action.slot, items.length), query: '' },
        shelf: held?.kind ?? state.shelf,
      };
    }
    case 'closeShop':
      return { ...state, shop: null };
    case 'showShelf':
      return { ...state, shelf: action.kind, shop: state.shop && { ...state.shop, query: '' } };
    case 'searchShop':
      return { ...state, shop: state.shop && { ...state.shop, query: action.query } };
    case 'buyItem':
      return state.shop ? buyItem({ rules, state, shop: state.shop, item: action.item }) : state;
    case 'removeItem': {
      if (!state.shop) return state;
      const { side, slot } = state.shop;
      const loadout = { ...state[side], items: state[side].items.filter((_, index) => index !== slot) };
      const steps = side === 'me' ? withoutMissingItems(state.steps, loadout) : state.steps;
      return { ...state, [side]: loadout, steps };
    }
    default: {
      const unhandled: never = action;
      return unhandled;
    }
  }
}
