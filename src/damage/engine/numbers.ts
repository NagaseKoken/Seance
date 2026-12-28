import type { Scope, Stat } from '@/damage/model';
import { multiplierOf, NO_NUMBERS, readAmount, readFactor, sum, type AmountContext } from './amount';
import { netShare, shareKept } from './diminish';
import type { HeldBoost, Side } from './side';

const SLOWEST_FIRE_RATE = -50;
const GUN_DAMAGE_SHARE_IN_MELEE = 0.5;
const ROUNDING_SLACK = 1e-6;

type LimitedStat = 'spirit' | 'abilityDuration' | 'spiritDamage';

export interface LimitedBoost {
  stat: LimitedStat;
  scope: Exclude<Scope, 'everything'>;
  value: number;
}

export interface EnemyBoost {
  held: HeldBoost;
  context: AmountContext;
}

export interface SideNumbers {
  context: AmountContext;
  health: number;
  shield: number;
  closeGunDamage: number;
  farGunDamage: number;
  gunDamageAboveHalfHealth: number;
  gunDamagePerBullet: number;
  spiritDamagePerBullet: readonly { label: string; damage: number }[];
  fireRate: number;
  ammo: number;
  ammoFlat: number;
  reload: number;
  falloffRange: number;
  meleeDamage: number;
  nextHeavyMeleeDamage: number;
  armorPierceShare: number;
  dealtMultiplier: number;
  spiritDealtMultiplier: number;
  takenMultiplier: number;
  kept: { bullet: number; piercingBullet: number; spirit: number; melee: number };
  limited: readonly LimitedBoost[];
}

const isBelow = (value: number): boolean => value < 0;
const isAbove = (value: number): boolean => value > 0;

export const belongsToHolder = ({ boost }: HeldBoost): boolean => boost.to === 'self' || boost.stat === 'armorPierce';

const valueOf = ({ boost, level, count }: HeldBoost, context: AmountContext): number =>
  readAmount(boost.amount, context, level) * readFactor(boost.factor, context, level) * count;

export function numbersOf({
  side,
  own,
  fromEnemy = [],
}: {
  side: Side;
  own: readonly HeldBoost[];
  fromEnemy?: readonly EnemyBoost[];
}): SideNumbers {
  const { hero, boons, invested } = side;
  const contributions = [...own.map((held) => ({ held, context: null })), ...fromEnemy];
  const byStat = Map.groupBy(contributions, ({ held }) => held.boost.stat);
  const read = (stat: Stat, context: AmountContext) =>
    (byStat.get(stat) ?? []).map(({ held, context: enemyContext }) => ({ held, value: valueOf(held, enemyContext ?? context) }));
  const values = (stat: Stat, context: AmountContext) => read(stat, context).map(({ value }) => value);
  const total = (stat: Stat, context: AmountContext) => sum(values(stat, context));
  const splitByScope = (stat: LimitedStat, context: AmountContext) => {
    const entries = read(stat, context);
    return {
      everywhere: entries.flatMap(({ held, value }) => (held.boost.scope === 'everything' ? [value] : [])),
      limited: entries.flatMap(({ held: { boost }, value }): LimitedBoost[] =>
        boost.scope === 'everything' ? [] : [{ stat, scope: boost.scope, value }],
      ),
    };
  };
  const splitByTrigger = (stat: Stat, trigger: HeldBoost['boost']['trigger'], context: AmountContext) => {
    const entries = read(stat, context);
    return {
      picked: sum(entries.flatMap(({ held, value }) => (held.boost.trigger === trigger ? [value] : []))),
      rest: sum(entries.flatMap(({ held, value }) => (held.boost.trigger === trigger ? [] : [value]))),
    };
  };

  const fromLevel = { ...NO_NUMBERS, boons };
  const duration = splitByScope('abilityDuration', fromLevel);
  const withDuration = { ...fromLevel, abilityDuration: sum(duration.everywhere) };
  const spiritPower = splitByScope('spirit', withDuration);
  const spiritMultiplier = values('spiritPercent', withDuration).reduce((product, percent) => product * multiplierOf(percent), 1);
  const spirit = (hero.perBoon.spirit * boons + invested.spirit + sum(spiritPower.everywhere)) * spiritMultiplier;
  const withSpirit = { ...withDuration, spirit };
  const gun = splitByTrigger('gunDamage', 'enemyAboveHalfHealth', withSpirit);
  const withGun = { ...withSpirit, gunDamage: invested.weapon + gun.rest };
  const melee = splitByTrigger('meleeDamage', 'nextHeavyMelee', withGun);
  const meleeDamage = melee.rest + withGun.gunDamage * GUN_DAMAGE_SHARE_IN_MELEE;
  const lightMelee = hero.lightMelee + hero.perBoon.melee * boons;
  const heavyMelee =
    hero.heavyMelee * (hero.lightMelee ? lightMelee / hero.lightMelee : 1) + hero.perSpirit.heavyMelee * spirit;
  const context: AmountContext = {
    ...withGun,
    lightMelee: lightMelee * multiplierOf(meleeDamage),
    heavyMelee: heavyMelee * multiplierOf(meleeDamage),
  };

  const baseHealth = (hero.health + hero.perBoon.health * boons) * multiplierOf(invested.vitality + total('baseHealthPercent', context));
  const health = Math.ceil(
    (baseHealth + total('health', context)) * multiplierOf(total('healthPercent', context)) - ROUNDING_SLACK,
  );
  const fireRates = values('fireRate', context);
  const fireRateGained = sum(fireRates.filter(isAbove)) + hero.perSpirit.fireRate * spirit;
  const spiritDamage = splitByScope('spiritDamage', context);

  const innateBulletResist = hero.innate.bulletResist + hero.perBoon.bulletResist * boons + hero.perSpirit.bulletResist * spirit;
  const innateSpiritResist = hero.innate.spiritResist + hero.perBoon.spiritResist * boons + hero.perSpirit.spiritResist * spirit;
  const bulletResists = values('bulletResist', context);
  const allBulletResists = [...bulletResists, innateBulletResist];
  const bulletResistsAgainstMelee = hero.perSpirit.bulletResist ? bulletResists : allBulletResists;

  return {
    context,
    health,
    shield: total('shield', context) + (health * total('shieldOfMaxHealth', context)) / 100,
    closeGunDamage: total('closeGunDamage', withSpirit),
    farGunDamage: total('farGunDamage', withSpirit),
    gunDamageAboveHalfHealth: gun.picked,
    gunDamagePerBullet: total('gunDamagePerBullet', context),
    spiritDamagePerBullet: read('spiritDamagePerBullet', context)
      .filter(({ value }) => value !== 0)
      .map(({ held, value }) => ({ label: held.sourceName, damage: value })),
    fireRate: Math.max(SLOWEST_FIRE_RATE, fireRateGained + 100 * netShare(fireRates.filter(isBelow))),
    ammo: total('ammo', context),
    ammoFlat: total('ammoFlat', context),
    reload: total('reload', context),
    falloffRange: total('falloffRange', context),
    meleeDamage,
    nextHeavyMeleeDamage: melee.picked,
    armorPierceShare: Math.min(1, total('armorPierce', context) / 100),
    dealtMultiplier: 1 + netShare(values('allDamage', context)),
    spiritDealtMultiplier: 1 + netShare(spiritDamage.everywhere),
    takenMultiplier: multiplierOf(total('damageTaken', context)),
    kept: {
      bullet: shareKept(allBulletResists),
      piercingBullet: 1 + sum(allBulletResists.filter(isBelow).map(Math.abs)) / 100,
      spirit: shareKept([...values('spiritResist', context), innateSpiritResist]),
      melee: shareKept([...bulletResistsAgainstMelee, ...values('meleeResist', context).filter(isAbove)]),
    },
    limited: [...duration.limited, ...spiritPower.limited, ...spiritDamage.limited],
  };
}
