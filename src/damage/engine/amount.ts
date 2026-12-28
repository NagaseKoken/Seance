import type { Upgrades } from '@/damage/fight';
import type { Amount, Factor, Scaling } from '@/damage/model';

export type UpgradeLevel = Upgrades[number];

export type AmountContext = Readonly<Record<Exclude<Scaling, 'boonsThenGunDamage'>, number>>;

export const NO_NUMBERS: AmountContext = { spirit: 0, lightMelee: 0, heavyMelee: 0, gunDamage: 0, boons: 0, abilityDuration: 0 };

export const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);
export const multiplierOf = (percent: number): number => 1 + percent / 100;

function upgrade({ base, scale, upgrades = [] }: Amount, level: UpgradeLevel): { base: number; by: number } {
  return upgrades
    .filter(({ tier }) => tier <= level)
    .reduce(
      (amount, { change, by }) => {
        switch (change) {
          case 'add':
            return { ...amount, base: amount.base + by };
          case 'addPercent':
            return { ...amount, base: amount.base * multiplierOf(by) };
          case 'addToScale':
            return { ...amount, by: amount.by + by };
          case 'multiplyScale':
            return { ...amount, by: amount.by * by };
        }
      },
      { base, by: scale?.by ?? 0 },
    );
}

export function readAmount(amount: Amount, context: AmountContext, level: UpgradeLevel = 0): number {
  const { base, by } = upgrade(amount, level);
  const scaling = amount.scale?.with;
  if (!scaling) return base;
  if (scaling === 'abilityDuration') return base * multiplierOf(context.abilityDuration);
  if (scaling === 'boonsThenGunDamage') return (base + by * context.boons) * multiplierOf(context.gunDamage);
  return base + by * context[scaling];
}

export function readFactor(factor: Factor | undefined, context: AmountContext, level: UpgradeLevel): number {
  if (!factor || factor.kind === 'percentOfBullet') return 1;
  const amount = readAmount(factor.amount, context, level);
  return factor.kind === 'percent' ? amount / 100 : amount;
}
