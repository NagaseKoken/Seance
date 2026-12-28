import type { Engine, Loadout, Step, StepOption, Upgrades } from '@/damage/fight';
import type { AbilityIndex, AbilityRules, Boost, Gun, HeroRules, ItemRules, Rules, Stat } from '@/damage/model';
import { readAmount, type UpgradeLevel } from './amount';
import { permanentNumbers } from './battle';
import { ABILITY_INDEXES, findHero, findItem, hitsAt, isUnlocked, sideOf, ULTIMATE } from './side';

const SHORTEST_ADJUSTABLE_SECONDS = 2.4;
const LONGEST_FULL_SECONDS = 8;
const USUAL_SECONDS = 4;
const SUGGESTED_LEVEL = 20;
const MOST_SUGGESTED_BULLETS = 12;
const SUGGESTED_HEADSHOT_SHARE = 1 / 4;
const ADDED_BULLETS = { main: 5, other: 3 };

const HELPS_THE_ATTACK: Readonly<Record<Boost['to'], ReadonlySet<Stat>>> = {
  self: new Set<Stat>(['gunDamagePerBullet', 'spiritDamagePerBullet', 'fireRate', 'gunDamage', 'spirit', 'allDamage', 'meleeDamage']),
  enemy: new Set<Stat>(['bulletResist', 'spiritResist', 'meleeResist', 'damageTaken']),
};

export const hasCastHits = ({ hits }: ItemRules): boolean => hits.some(({ trigger }) => trigger === 'cast');

const canHeadshot = ({ headshotMultiplier }: Gun): boolean => headshotMultiplier !== null;

const helpfulBoosts = ({ boosts, isPassive }: AbilityRules, level: UpgradeLevel): Boost[] =>
  isPassive ? [] : boosts.filter((boost) => isUnlocked(boost, level) && HELPS_THE_ATTACK[boost.to].has(boost.stat));

export const helpsLaterHits: Engine['helpsLaterHits'] = ({ ability, level }) =>
  helpfulBoosts(ability, level).some(({ isOnByDefault }) => isOnByDefault.attacking);

function fullSeconds(rules: Rules, loadout: Loadout, index: AbilityIndex): number {
  const side = sideOf({ rules, loadout, role: 'attacking' });
  const { context } = permanentNumbers(side);
  const level = loadout.upgrades[index];
  const lengths = hitsAt(side.hero.abilities[index], level).flatMap(({ overTime, isOnByDefault }) =>
    overTime && isOnByDefault ? [readAmount(overTime.seconds, context, level)] : [],
  );
  return Math.round(10 * Math.max(0, ...lengths)) / 10;
}

const abilityStep = (rules: Rules, loadout: Loadout, index: AbilityIndex): Step => ({
  kind: 'ability',
  ability: index,
  times: 1,
  seconds: fullSeconds(rules, loadout, index) > LONGEST_FULL_SECONDS ? USUAL_SECONDS : null,
});

export const stepName: Engine['stepName'] = ({ rules, hero: slug, step }) => {
  const hero = findHero(rules, slug);
  switch (step.kind) {
    case 'gun':
      return (hero.guns[step.gun] ?? hero.guns[0]).label;
    case 'ability':
      return hero.abilities[step.ability].name;
    case 'melee':
      return step.swing === 'light' ? 'Light melee' : 'Heavy melee';
    case 'item':
      return findItem(rules, step.item)?.name ?? 'Unknown item';
  }
};

export const secondsLimit: Engine['secondsLimit'] = ({ rules, loadout, step }) => {
  if (step.kind !== 'ability') return null;
  const seconds = fullSeconds(rules, loadout, step.ability);
  return seconds > SHORTEST_ADJUSTABLE_SECONDS ? seconds : null;
};

export const stepOptions: Engine['stepOptions'] = ({ rules, loadout }) => {
  const hero = findHero(rules, loadout.hero);
  const guns = hero.guns.map((gun, index): Step => {
    const isMain = index === 0;
    const bullets = isMain ? ADDED_BULLETS.main : ADDED_BULLETS.other;
    return { kind: 'gun', gun: index, bullets, headshots: isMain && canHeadshot(gun) ? 1 : 0 };
  });
  const abilities = ABILITY_INDEXES.filter((index) => {
    const ability = hero.abilities[index];
    const level = loadout.upgrades[index];
    return hitsAt(ability, level).length > 0 || helpfulBoosts(ability, level).length > 0;
  }).map((index) => abilityStep(rules, loadout, index));
  const items = loadout.items.flatMap((id): Step[] => {
    const item = findItem(rules, id);
    return item && hasCastHits(item) ? [{ kind: 'item', item: id, times: 1 }] : [];
  });
  const steps: Step[] = [
    ...guns,
    ...abilities,
    { kind: 'melee', swing: 'light', times: 1 },
    { kind: 'melee', swing: 'heavy', times: 1 },
    ...items,
  ];
  return steps.map((step): StepOption => ({ step, name: stepName({ rules, hero: hero.slug, step }) }));
};

function openingShots({ guns: [gun] }: HeroRules): Step {
  const bullets = Math.min(MOST_SUGGESTED_BULLETS, gun.magazine);
  return { kind: 'gun', gun: 0, bullets, headshots: canHeadshot(gun) ? Math.round(bullets * SUGGESTED_HEADSHOT_SHARE) : 0 };
}

const freshLoadout = (hero: string, upgrades: Upgrades): Loadout => ({
  hero,
  level: SUGGESTED_LEVEL,
  items: [],
  upgrades,
  switches: {},
  counts: {},
});

export const suggestAttack: Engine['suggestAttack'] = ({ rules, hero: slug, upgrades }) => {
  const hero = findHero(rules, slug);
  const loadout = freshLoadout(hero.slug, upgrades);
  const doesDamage = (index: AbilityIndex) => hitsAt(hero.abilities[index], upgrades[index]).length > 0;
  const damaging = ABILITY_INDEXES.filter(doesDamage);
  const helping = ABILITY_INDEXES.filter((index) => !doesDamage(index) && helpsLaterHits({ ability: hero.abilities[index], level: upgrades[index] }));
  return [
    ...damaging.filter((index) => index !== ULTIMATE).map((index) => abilityStep(rules, loadout, index)),
    ...helping.map((index): Step => ({ kind: 'ability', ability: index, times: 1, seconds: null })),
    openingShots(hero),
    ...damaging.filter((index) => index === ULTIMATE).map((index) => abilityStep(rules, loadout, index)),
  ];
};
