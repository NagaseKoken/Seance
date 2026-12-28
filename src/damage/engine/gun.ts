import type { Gun } from '@/damage/model';
import { multiplierOf } from './amount';
import type { SideNumbers } from './numbers';
import type { Side } from './side';

const SHORTEST_RELOAD_SHARE = 0.1;
const ROUNDING_SLACK = 1e-6;

export interface ReadyGun {
  rules: Gun;
  damage: number;
  magazine: number;
  secondsPerShot: number;
  reloadSeconds: number;
}

const speedOf = (fireRate: number): number => (fireRate >= 0 ? multiplierOf(fireRate) : 1 / multiplierOf(-fireRate));

export function readyGun({ side, numbers, index = 0 }: { side: Side; numbers: SideNumbers; index?: number }): ReadyGun {
  const { hero, boons } = side;
  const { spirit } = numbers.context;
  const rules = hero.guns[index] ?? hero.guns[0];
  const { burst, reloadsOneByOne, reloadSeconds, secondsBetweenShots } = rules;
  const magazine = Math.max(
    1,
    Math.ceil((rules.magazine + rules.magazinePerSpirit * spirit + numbers.ammoFlat) * multiplierOf(numbers.ammo) - ROUNDING_SLACK),
  );
  const shots = burst?.shots ?? 1;
  const cycle = secondsBetweenShots + (burst ? shots * burst.secondsBetween : 0);
  const fullReload = reloadsOneByOne ? reloadsOneByOne.firstDelay + reloadSeconds * magazine : reloadSeconds;
  return {
    rules,
    damage: rules.damage + rules.damagePerBoon * boons + rules.damagePerSpirit * spirit,
    magazine,
    secondsPerShot: cycle / speedOf(numbers.fireRate) / shots,
    reloadSeconds: fullReload * Math.max(SHORTEST_RELOAD_SHARE, multiplierOf(numbers.reload)),
  };
}

export function distanceShare(
  { falloff, range }: Gun,
  { distance, falloffRange, boons }: { distance: number; falloffRange: number; boons: number },
): number {
  if (range && distance > range.metres + range.perBoon * boons) return 0;
  const start = falloff.startMetres * multiplierOf(falloffRange);
  const end = falloff.endMetres * multiplierOf(falloffRange);
  if (distance <= start || end <= start) return 1;
  if (distance > end && falloff.stopsAtEnd) return 0;
  if (distance >= end) return falloff.endShare;
  return 1 - ((1 - falloff.endShare) * (distance - start)) / (end - start);
}
