import type { CounterControl, Engine, Role, Switch } from '@/damage/fight';
import type { BoostTrigger, Stat } from '@/damage/model';
import { readAmount } from './amount';
import { restingNumbers } from './battle';
import { counterKey, hitKey } from './keys';
import { belongsToHolder } from './numbers';
import { chosenHitState, countOf, findHero, hitsAt, isUnlocked, limitOf, ownAbility, sideOf, type HeldBoost } from './side';

type StatSet = ReadonlySet<Stat>;

const DECIDED_BY_THE_FIGHT: ReadonlySet<BoostTrigger> = new Set<BoostTrigger>(['always', 'closeRange', 'farRange', 'enemyAboveHalfHealth']);
const PROTECTION: StatSet = new Set<Stat>([
  'bulletResist',
  'spiritResist',
  'meleeResist',
  'health',
  'healthPercent',
  'baseHealthPercent',
  'shield',
  'shieldOfMaxHealth',
]);
const NO_EXTRA_DAMAGE: StatSet = new Set<Stat>([...PROTECTION, 'ammo', 'ammoFlat']);
const WEAKENS_THE_TARGET: StatSet = new Set<Stat>(['bulletResist', 'spiritResist', 'meleeResist', 'damageTaken']);
const WEAKENS_THE_ATTACKER: StatSet = new Set<Stat>(['gunDamage', 'spirit', 'spiritDamage', 'allDamage', 'fireRate']);
const COUNTS_FOR_THE_ENEMY: StatSet = new Set<Stat>(['health', 'bulletResist', 'spiritResist']);

const toSentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const MATTERS = {
  attacking: (held: HeldBoost) =>
    belongsToHolder(held) ? !NO_EXTRA_DAMAGE.has(held.boost.stat) : WEAKENS_THE_TARGET.has(held.boost.stat),
  defending: (held: HeldBoost) => (belongsToHolder(held) ? PROTECTION : WEAKENS_THE_ATTACKER).has(held.boost.stat),
} as const;

export const mattersToTheFight = (held: HeldBoost, role: Role): boolean => MATTERS[role](held);

export const switchesOf: Engine['switchesOf'] = ({ rules, loadout, role, steps }) => {
  const side = sideOf({ rules, loadout, role });
  const { context } = restingNumbers(side);
  const cast = new Set(steps.flatMap((step) => (step.kind === 'ability' ? [step.ability] : [])));
  const isInPlay = ({ ability, key }: HeldBoost) =>
    role === 'defending' || !ability || ability.isPassive || cast.has(ability.index) || loadout.switches[key] !== undefined;
  const changesTheFight = (held: HeldBoost) => mattersToTheFight(held, role) && readAmount(held.boost.amount, context, held.level) !== 0;

  const switchable = side.boosts.filter(({ boost }) => boost.when !== null && !DECIDED_BY_THE_FIGHT.has(boost.trigger));
  return [...Map.groupBy(switchable, ({ key }) => key).values()].flatMap((group): Switch[] => {
    const [first] = group;
    return first && isInPlay(first) && group.some(changesTheFight)
      ? [{ key: first.key, name: first.sourceName, when: toSentence(first.boost.when ?? ''), isOn: first.isOn }]
      : [];
  });
};

export const hitSwitchesOf: Engine['hitSwitchesOf'] = ({ setup: { rules, me }, row }) => {
  if (row.step.kind !== 'ability') return [];
  const hero = findHero(rules, me.hero);
  const source = ownAbility(me, hero, row.step.ability);
  return hitsAt(hero.abilities[row.step.ability], source.level).flatMap((hit): Switch[] => {
    if (hit.when === null) return [];
    const didLand = row.parts.some(({ label }) => label === hit.label);
    const isOn = chosenHitState(source, hit, me) ?? (hit.needsEnemyUnderHalfHealth ? didLand : hit.isOnByDefault);
    return [{ key: hitKey(source.key, hit.id), name: hit.label, when: toSentence(hit.when), isOn }];
  });
};

export const countersOf: Engine['countersOf'] = ({ rules, loadout, role }) => {
  const side = sideOf({ rules, loadout, role });
  const { context } = restingNumbers(side);
  return side.sources.flatMap((source) =>
    source.rules.counters
      .filter((counter) => isUnlocked(counter, source.level))
      .filter(({ gives }) => role === 'attacking' || (gives && COUNTS_FOR_THE_ENEMY.has(gives.stat)))
      .map((counter): CounterControl => {
        const count = countOf(source, counter, loadout);
        return {
          key: counterKey(source.key, counter.id),
          label: counter.label,
          count,
          max: counter.max === null ? null : limitOf(counter, source.level),
          gives: counter.gives ? { stat: counter.gives.stat, amount: count * readAmount(counter.gives.amount, context, source.level) } : null,
          usedBy: source.rules.name,
        };
      }),
  );
};
