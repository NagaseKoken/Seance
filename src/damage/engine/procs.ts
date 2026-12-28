import type { Hit } from '@/damage/model';
import { readAmount } from './amount';
import { isHitOn, isInReach, type Battle } from './battle';
import { strike, type Shot } from './strike';

export type ProcEvent =
  | { trigger: 'bullet' | 'headshot'; shot: Shot }
  | { trigger: 'bigAbilityHit'; damage: number }
  | { trigger: 'bulletBuildUp' | 'melee' | 'chosenAbility' | 'ultimate' | 'spiritDamageDealt' };

function reachesThreshold(battle: Battle, { threshold }: Hit, event: ProcEvent): boolean {
  if (!threshold) return true;
  const needed = readAmount(threshold, battle.mine.context);
  if (event.trigger === 'bigAbilityHit') return event.damage >= needed;
  return event.trigger !== 'spiritDamageDealt' || battle.spiritDealt >= needed;
}

function averageShare({ hit, chance, cooldown, shot }: { hit: Hit; chance: number; cooldown: number; shot: Shot | undefined }): number {
  if (!shot) return chance;
  const share = chance / (1 + (chance * cooldown) / shot.secondsPerShot);
  return hit.type === 'spirit' ? share * shot.distanceShare : share;
}

const secondsToWait = ({ trigger }: ProcEvent, cooldown: number): number => (trigger === 'bulletBuildUp' ? Infinity : cooldown);

export function triggerProcs(battle: Battle, event: ProcEvent): void {
  const shot = 'shot' in event ? event.shot : undefined;
  for (const { key, source, hit } of battle.procs.get(event.trigger) ?? []) {
    if (!isInReach(hit.reach, battle.distance) || !isHitOn(battle, source, hit) || !reachesThreshold(battle, hit, event)) continue;
    const { context } = battle.mine;
    const cooldown = hit.cooldown ? readAmount(hit.cooldown, context) : 0;
    if (hit.chancePercent) {
      const chance = readAmount(hit.chancePercent, context) / 100;
      strike(battle, { hit, context, shot, multiplier: averageShare({ hit, chance, cooldown, shot }) });
      continue;
    }
    const secondsSinceLast = battle.seconds - (battle.procTimes.get(key) ?? -Infinity);
    if (!hit.onEveryBullet && secondsSinceLast < secondsToWait(event, cooldown)) continue;
    battle.procTimes.set(key, battle.seconds);
    strike(battle, { hit, context, shot });
  }
}
