import type { Kind } from '@/catalog/schema';
import type { Loadout, Role } from '@/damage/fight';
import type { AbilityIndex, AbilityRules, Boost, Counter, HeroRules, Hit, ItemRules, Rules, Source, Tier } from '@/damage/model';
import { NO_NUMBERS, readAmount, sum, type UpgradeLevel } from './amount';
import { abilityKey, counterKey, hitKey, itemKey, switchKey } from './keys';

export const ABILITY_INDEXES = [0, 1, 2, 3] as const satisfies readonly AbilityIndex[];
export const ULTIMATE: AbilityIndex = 3;

const MOST_COUNTED = 999;

export interface OwnedSource {
  key: string;
  rules: Source;
  level: UpgradeLevel;
  ability: { index: AbilityIndex; isPassive: boolean } | null;
}

export interface HeldBoost {
  boost: Boost;
  key: string;
  sourceKey: string;
  sourceName: string;
  level: UpgradeLevel;
  ability: OwnedSource['ability'];
  count: number;
  isOn: boolean;
  isTurnedOnByHand: boolean;
}

export interface Side {
  role: Role;
  loadout: Loadout;
  hero: HeroRules;
  boons: number;
  sources: readonly OwnedSource[];
  boosts: readonly HeldBoost[];
  invested: Readonly<Record<Kind, number>>;
}

export function findHero(rules: Rules, slug: string): HeroRules {
  const hero = rules.heroes.find((candidate) => candidate.slug === slug) ?? rules.heroes[0];
  if (!hero) throw new Error('The damage rules have no heroes.');
  return hero;
}

export const findItem = (rules: Rules, id: number): ItemRules | undefined => rules.items.find((item) => item.id === id);

export const isUnlocked = ({ fromTier }: { fromTier?: Tier }, level: UpgradeLevel): boolean => fromTier === undefined || level >= fromTier;

export const hitsAt = ({ hits }: AbilityRules, level: UpgradeLevel): Hit[] => hits.filter((hit) => isUnlocked(hit, level));

export const ownAbility = (loadout: Loadout, hero: HeroRules, index: AbilityIndex): OwnedSource => {
  const rules = hero.abilities[index];
  return { key: abilityKey(rules.id), rules, level: loadout.upgrades[index], ability: { index, isPassive: rules.isPassive } };
};

export const ownItem = (rules: ItemRules): OwnedSource => ({ key: itemKey(rules.id), rules, level: 0, ability: null });

export const limitOf = ({ max }: Counter, level: UpgradeLevel): number =>
  max === null ? MOST_COUNTED : Math.round(readAmount(max, NO_NUMBERS, level));

export const countOf = ({ key, level }: OwnedSource, counter: Counter, { counts }: Loadout): number =>
  Math.min(counts[counterKey(key, counter.id)] ?? counter.start, limitOf(counter, level));

export function countById(source: OwnedSource, id: string | undefined, loadout: Loadout): number {
  const counter = source.rules.counters.find((candidate) => candidate.id === id);
  return counter ? countOf(source, counter, loadout) : 1;
}

export const chosenHitState = ({ key }: OwnedSource, hit: Hit, { switches }: Loadout): boolean | undefined => switches[hitKey(key, hit.id)];

function boostsFrom(source: OwnedSource, loadout: Loadout, role: Role): HeldBoost[] {
  const { rules, level, ability } = source;
  const conditional = rules.boosts
    .filter((boost) => isUnlocked(boost, level))
    .map((boost): HeldBoost => {
      const key = switchKey(source.key, boost.when);
      const chosen = loadout.switches[key];
      return {
        boost,
        key,
        sourceKey: source.key,
        sourceName: rules.name,
        level,
        ability,
        count: countById(source, boost.counter, loadout),
        isOn: boost.trigger === 'always' || (chosen ?? boost.isOnByDefault[role]),
        isTurnedOnByHand: chosen === true,
      };
    });
  const counted = rules.counters.flatMap((counter): HeldBoost[] =>
    counter.gives && isUnlocked(counter, level)
      ? [
          {
            boost: { ...counter.gives, trigger: 'always', scope: 'everything', when: null, isOnByDefault: { attacking: true, defending: true } },
            key: counterKey(source.key, counter.id),
            sourceKey: source.key,
            sourceName: counter.label,
            level,
            ability,
            count: countOf(source, counter, loadout),
            isOn: true,
            isTurnedOnByHand: false,
          },
        ]
      : [],
  );
  return [...conditional, ...counted];
}

const highestReached = (steps: Rules['investment'][Kind], spent: number): number =>
  steps.reduce((bonus, step) => (spent >= step.souls ? step.bonus : bonus), 0);

export function sideOf({ rules, loadout, role }: { rules: Rules; loadout: Loadout; role: Role }): Side {
  const hero = findHero(rules, loadout.hero);
  const items = loadout.items.flatMap((id) => findItem(rules, id) ?? []);
  const sources = [...ABILITY_INDEXES.map((index) => ownAbility(loadout, hero, index)), ...items.map(ownItem)];
  const investedIn = (kind: Kind) =>
    highestReached(rules.investment[kind], sum(items.filter((item) => item.kind === kind).map(({ price }) => price)));
  return {
    role,
    loadout,
    hero,
    boons: loadout.level - 1,
    sources,
    boosts: sources.flatMap((source) => boostsFrom(source, loadout, role)),
    invested: { weapon: investedIn('weapon'), vitality: investedIn('vitality'), spirit: investedIn('spirit') },
  };
}
