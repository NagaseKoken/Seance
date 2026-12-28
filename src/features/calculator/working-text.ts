import type { FightRow, ShotFacts } from '@/damage/fight';
import type { AbilityRules } from '@/damage/model';
import { oneDecimal, percent, signedPercent } from './number-text';

function resistLine({ enemy, resist, kind }: { enemy: string; resist: number; kind: string }): string[] {
  const rounded = Math.round(resist);
  if (rounded === 0) return [];
  return rounded > 0
    ? [`${enemy} blocks ${rounded}% of ${kind} damage.`]
    : [`${enemy} takes ${-rounded}% more ${kind} damage.`];
}

function shotLines({ shot, distance, hasHeadshots }: { shot: ShotFacts; distance: number; hasHeadshots: boolean }): string[] {
  const { base, pellets, gunDamagePercent, distanceShare, headshotMultiplier } = shot;
  const start = `${oneDecimal(base)}${pellets > 1 ? ` x ${pellets} pellets` : ''}`;
  const boosted = oneDecimal(base * (1 + gunDamagePercent / 100));
  return [
    `Each bullet starts at ${start}. Your ${signedPercent(gunDamagePercent)} gun damage makes it ${boosted}.`,
    `At ${distance} ${distance === 1 ? 'metre' : 'metres'} it keeps ${distanceShare < 1 ? percent(distanceShare * 100) : 'all'} of that.`,
    ...(hasHeadshots && headshotMultiplier !== null
      ? [`A headshot does ${percent(headshotMultiplier * 100)} of a body shot.`]
      : []),
  ];
}

export function workingLines({
  row,
  enemy,
  distance,
  ability,
}: {
  row: FightRow;
  enemy: string;
  distance: number;
  ability: AbilityRules | null;
}): string[] {
  const { step, shot, byType, resistPercent } = row;
  const isGun = step.kind === 'gun';
  return [
    ...(isGun && shot ? shotLines({ shot, distance, hasHeadshots: step.headshots > 0 }) : []),
    ...(isGun ? resistLine({ enemy, resist: resistPercent.bullet, kind: 'bullet' }) : []),
    ...(shot && shot.reloads > 0 ? [`Includes ${shot.reloads} ${shot.reloads === 1 ? 'reload' : 'reloads'}.`] : []),
    ...(ability ? [`With ${Math.round(row.spiritPower)} spirit power.`] : []),
    ...(ability?.note ? [`Not certain: ${ability.note}`] : []),
    ...(byType.spirit > 0 ? resistLine({ enemy, resist: resistPercent.spirit, kind: 'spirit' }) : []),
    ...(byType.melee > 0 ? resistLine({ enemy, resist: resistPercent.melee, kind: 'melee' }) : []),
  ];
}
