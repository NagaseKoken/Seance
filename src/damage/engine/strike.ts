import type { DamageType, Hit } from '@/damage/model';
import { multiplierOf, readAmount, readFactor, type AmountContext, type UpgradeLevel } from './amount';
import { noteEvent, type Battle } from './battle';
import { readyGun } from './gun';

export interface Shot {
  secondsPerShot: number;
  distanceShare: number;
  headshotMultiplier: number;
  baseDamage: number;
  bodyDamage: number;
}

export interface Strike {
  hit: Hit;
  context: AmountContext;
  level?: UpgradeLevel;
  count?: number;
  multiplier?: number;
  shot?: Shot | undefined;
  mostSeconds?: number;
}

export const averageBulletKept = ({ mine, theirs }: Battle): number =>
  theirs.kept.bullet * (1 - mine.armorPierceShare) + theirs.kept.piercingBullet * mine.armorPierceShare;

function typeMultiplier(battle: Battle, type: DamageType): number {
  const { mine, theirs } = battle;
  switch (type) {
    case 'gun':
      return averageBulletKept(battle);
    case 'spirit':
      return mine.spiritDealtMultiplier * theirs.kept.spirit;
    case 'melee':
      return theirs.kept.melee;
    case 'pure':
      return 1;
  }
}

export function land(
  battle: Battle,
  { type, label, damage, cannotKill = false }: { type: DamageType; label: string; damage: number; cannotKill?: boolean },
): number {
  const { mine, theirs, tally } = battle;
  const full = Math.max(0, damage * mine.dealtMultiplier * theirs.takenMultiplier * typeMultiplier(battle, type));
  const dealt = cannotKill ? Math.min(full, Math.max(0, battle.health - 1) + battle.shield) : full;
  const absorbed = Math.min(battle.shield, dealt);
  battle.shield -= absorbed;
  battle.health -= dealt - absorbed;
  if (battle.health <= 0) battle.kill ??= { row: battle.row, seconds: battle.seconds, bullets: battle.bullets };

  tally.total += dealt;
  tally.byType[type] += dealt;
  const part = tally.parts.find((candidate) => candidate.label === label && candidate.type === type);
  if (part) {
    part.damage += dealt;
    part.count += 1;
  } else {
    tally.parts.push({ label, type, damage: dealt, count: 1 });
  }

  if (type === 'spirit' || type === 'pure') battle.spiritDealt += dealt;
  if (type === 'spirit') noteEvent(battle, 'spiritDamageDealt');
  return dealt;
}

function healthCounted({ health, fullHealth }: Battle, of: 'current' | 'max' | 'missing'): number {
  const current = Math.max(0, health);
  return { current, max: fullHealth, missing: Math.max(0, fullHealth - current) }[of];
}

function bulletDamage(battle: Battle, { usesBaseBullet }: Hit, shot: Shot | undefined): number {
  if (shot) return usesBaseBullet ? shot.baseDamage : shot.bodyDamage;
  const { damage, rules } = readyGun({ side: battle.me, numbers: battle.mine });
  return damage * multiplierOf(battle.mine.context.gunDamage) * rules.pelletsOnOneTarget;
}

interface Timing {
  context: AmountContext;
  level: UpgradeLevel;
  mostSeconds: number;
}

function ticksOf({ overTime }: Hit, { context, level, mostSeconds }: Timing): number[] {
  if (!overTime) return [1];
  const { every, ramp } = overTime;
  const seconds = Math.min(readAmount(overTime.seconds, context, level), mostSeconds);
  const share = overTime.isPerSecond ? every : 1;
  const ticks = Array.from({ length: Math.max(1, Math.round(seconds / every)) }, () => share);
  if (!ramp) return ticks;
  const rampSeconds = readAmount(ramp.seconds, context, level);
  const from = readAmount(ramp.fromPercent, context, level);
  const to = readAmount(ramp.toPercent, context, level);
  return ticks.map((full, index) => {
    const done = Math.min(1, ((index + 0.5) * every) / rampSeconds);
    return (full * (from + (to - from) * done)) / 100;
  });
}

export function strike(
  battle: Battle,
  { hit, context, level = 0, count = 1, multiplier = 1, shot, mostSeconds = Infinity }: Strike,
): number {
  const { type, label, flat, healthShare, factor, cannotKill = false } = hit;
  const bullet = factor?.kind === 'percentOfBullet' ? bulletDamage(battle, hit, shot) : 0;
  const carried = shot && type === 'gun' ? shot.distanceShare * shot.headshotMultiplier : 1;
  const flatDamage = flat ? readAmount(flat, context, level) : 0;
  const healthPercent = healthShare ? readAmount(healthShare.percent, context, level) : 0;
  const damageNow = () =>
    factor?.kind === 'percentOfBullet'
      ? (bullet * readAmount(factor.amount, context, level)) / 100
      : carried *
        (flatDamage + (healthShare ? (healthPercent / 100) * healthCounted(battle, healthShare.of) : 0)) *
        readFactor(factor, context, level);

  const ticks = ticksOf(hit, { context, level, mostSeconds });
  const times = (hit.times ? Math.round(readAmount(hit.times, context, level)) : 1) - (hit.skipsFirst ? 1 : 0);
  let dealt = 0;
  for (let time = 0; time < times; time += 1) {
    for (const share of ticks) {
      dealt += land(battle, { type, label, damage: damageNow() * share * count * multiplier, cannotKill });
    }
  }
  return dealt;
}
