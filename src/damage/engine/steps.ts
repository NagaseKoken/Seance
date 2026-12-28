import type { ShotFacts, Step } from '@/damage/fight';
import type { AbilityIndex } from '@/damage/model';
import { multiplierOf, sum } from './amount';
import { isHitOn, noteEvent, refresh, type Battle } from './battle';
import { distanceShare, readyGun } from './gun';
import type { LimitedBoost } from './numbers';
import { triggerProcs } from './procs';
import { countById, findItem, hitsAt, ownAbility, ownItem, ULTIMATE } from './side';
import { land, strike, type Shot } from './strike';

export const BODY_SHOTS = 'Bullets';
export const HEADSHOTS = 'Headshots';

const SECONDS_PER_CAST = 0.5;
const SECONDS_PER_ITEM = 0.3;
const SWINGS = {
  light: { label: 'Light melee', seconds: 0.7 },
  heavy: { label: 'Heavy melee', seconds: 1 },
} as const;
const BUILD_UP_SECONDS = 1.55;
const FEWEST_BUILD_UP_BULLETS = 4;
const ROUNDING_SLACK = 1e-9;

export interface StepFacts {
  spiritPower: number;
  shot: ShotFacts | null;
}

type StepOf<K extends Step['kind']> = Extract<Step, { kind: K }>;

function fireGun(battle: Battle, step: StepOf<'gun'>): StepFacts {
  const { mine, me, enemy, distance } = battle;
  const gun = readyGun({ side: me, numbers: mine, index: step.gun });
  const { rules, damage, magazine, secondsPerShot } = gun;
  const pellets = rules.pelletsOnOneTarget;
  const share = distanceShare(rules, { distance, falloffRange: mine.falloffRange, boons: me.boons });
  const rangeDamage = mine.closeGunDamage + mine.farGunDamage;
  const onHead = rules.headshotMultiplier === null ? null : 1 + (rules.headshotMultiplier - 1) * enemy.hero.headshotBonusTaken;
  const headshots = onHead === null ? 0 : Math.min(step.headshots, step.bullets);
  const buildUpBullets = Math.max(FEWEST_BUILD_UP_BULLETS, Math.round(BUILD_UP_SECONDS / rules.secondsBetweenShots));
  let left = magazine;
  let reloads = 0;
  let headshotsLanded = 0;

  for (let fired = 1; fired <= step.bullets; fired += 1) {
    if (left < rules.ammoPerShot) {
      battle.seconds += gun.reloadSeconds;
      left = magazine;
      reloads += 1;
    }
    left -= rules.ammoPerShot;
    const isHeadshot = headshotsLanded < Math.floor((fired * headshots) / step.bullets + ROUNDING_SLACK);
    if (isHeadshot) headshotsLanded += 1;

    const now = battle.mine;
    const gunDamage =
      now.context.gunDamage + rangeDamage + (battle.health > battle.fullHealth / 2 ? now.gunDamageAboveHalfHealth : 0);
    const shot: Shot = {
      secondsPerShot,
      distanceShare: share,
      headshotMultiplier: isHeadshot && onHead !== null ? onHead : 1,
      baseDamage: damage * pellets * share,
      bodyDamage: (damage * multiplierOf(gunDamage) + now.gunDamagePerBullet) * pellets * share,
    };
    battle.bullets += 1;
    land(battle, { type: 'gun', label: isHeadshot ? HEADSHOTS : BODY_SHOTS, damage: shot.bodyDamage * shot.headshotMultiplier });
    for (const extra of now.spiritDamagePerBullet) land(battle, { type: 'spirit', label: extra.label, damage: extra.damage * share });
    triggerProcs(battle, { trigger: 'bullet', shot });
    if (isHeadshot) triggerProcs(battle, { trigger: 'headshot', shot });
    noteEvent(battle, 'bullet');
    if (isHeadshot) noteEvent(battle, 'headshot');
    if (fired >= buildUpBullets) triggerProcs(battle, { trigger: 'bulletBuildUp' });
    battle.seconds += secondsPerShot;
    triggerProcs(battle, { trigger: 'spiritDamageDealt' });
  }

  return {
    spiritPower: mine.context.spirit,
    shot: {
      base: damage,
      pellets,
      gunDamagePercent: mine.context.gunDamage + rangeDamage,
      distanceShare: share,
      headshotMultiplier: onHead,
      reloads,
    },
  };
}

function boostsFor({ mine, me, chosenAbility }: Battle, index: AbilityIndex) {
  const reaches: Record<LimitedBoost['scope'], boolean> = {
    nextAbility: true,
    chosenAbility: index === chosenAbility,
    chargedAbility: me.hero.abilities[index].hasCharges,
    ultimate: index === ULTIMATE,
  };
  const reaching = mine.limited.filter(({ scope }) => reaches[scope]);
  const valuesOf = (stat: LimitedBoost['stat']) => reaching.filter((boost) => boost.stat === stat).map(({ value }) => value);
  return {
    context: {
      ...mine.context,
      spirit: mine.context.spirit + sum(valuesOf('spirit')),
      abilityDuration: mine.context.abilityDuration + sum(valuesOf('abilityDuration')),
    },
    multiplier: valuesOf('spiritDamage').reduce((product, percent) => product * multiplierOf(percent), 1),
  };
}

function castAbility(battle: Battle, { ability: index, times, seconds }: StepOf<'ability'>): StepFacts {
  const { hero, loadout } = battle.me;
  const source = ownAbility(loadout, hero, index);
  const { level } = source;
  const hits = hitsAt(hero.abilities[index], level);
  let spiritPower = battle.mine.context.spirit;

  for (let cast = 0; cast < times; cast += 1) {
    const { context, multiplier } = boostsFor(battle, index);
    spiritPower = context.spirit;
    let atOnce = 0;
    for (const hit of hits) {
      if (!isHitOn(battle, source, hit)) continue;
      const count = countById(source, hit.counter, loadout);
      const dealt = strike(battle, { hit, context, level, count, multiplier, mostSeconds: seconds ?? Infinity });
      if (!hit.overTime) atOnce += dealt;
    }
    battle.cast.add(index);
    refresh(battle);
    if (atOnce > 0) {
      triggerProcs(battle, { trigger: 'bigAbilityHit', damage: atOnce });
      if (index === battle.chosenAbility) triggerProcs(battle, { trigger: 'chosenAbility' });
      if (index === ULTIMATE) triggerProcs(battle, { trigger: 'ultimate' });
    }
    triggerProcs(battle, { trigger: 'spiritDamageDealt' });
    battle.seconds += SECONDS_PER_CAST;
  }
  return { spiritPower, shot: null };
}

function swing(battle: Battle, { swing: kind, times }: StepOf<'melee'>): StepFacts {
  const spiritPower = battle.mine.context.spirit;
  const { label, seconds } = SWINGS[kind];
  for (let swung = 0; swung < times; swung += 1) {
    const { context, meleeDamage, nextHeavyMeleeDamage } = battle.mine;
    const isBoosted = kind === 'heavy' && !battle.hasUsedHeavyMelee;
    const damage = kind === 'light' ? context.lightMelee : context.heavyMelee;
    const boosted = multiplierOf(meleeDamage + (isBoosted ? nextHeavyMeleeDamage : 0)) / multiplierOf(meleeDamage);
    land(battle, { type: 'melee', label, damage: damage * boosted });
    if (kind === 'heavy') battle.hasUsedHeavyMelee = true;
    triggerProcs(battle, { trigger: 'melee' });
    noteEvent(battle, 'melee');
    battle.seconds += seconds;
  }
  return { spiritPower, shot: null };
}

function castItem(battle: Battle, { item: id, times }: StepOf<'item'>): StepFacts {
  const spiritPower = battle.mine.context.spirit;
  const item = findItem(battle.rules, id);
  if (item) {
    const source = ownItem(item);
    for (let cast = 0; cast < times; cast += 1) {
      for (const hit of item.hits) {
        if (hit.trigger === 'cast' && isHitOn(battle, source, hit)) strike(battle, { hit, context: battle.mine.context });
      }
    }
  }
  battle.seconds += SECONDS_PER_ITEM;
  return { spiritPower, shot: null };
}

export function perform(battle: Battle, step: Step): StepFacts {
  switch (step.kind) {
    case 'gun':
      return fireGun(battle, step);
    case 'ability':
      return castAbility(battle, step);
    case 'melee':
      return swing(battle, step);
    case 'item':
      return castItem(battle, step);
  }
}
