import type { Amount, Scaling, Tier, TierChange } from '../model';
import { findProperty, isSameName, type Change, type Property, type Source } from './source';

const SCALING_BY_STAT: ReadonlyMap<string, Scaling> = new Map([
  ['ETechPower', 'spirit'],
  ['EStatsCount', 'spirit'],
  ['ELightMeleeDamage', 'lightMelee'],
  ['EHeavyMeleeDamage', 'heavyMelee'],
  ['EBaseWeaponDamageIncrease', 'gunDamage'],
  ['ELevelUpBoons', 'boons'],
  ['ETechDuration', 'abilityDuration'],
  ['EChannelDuration', 'abilityDuration'],
]);

const STAT_BY_FUNCTION: ReadonlyMap<string, string> = new Map([
  ['scale_function_tech_damage', 'ETechPower'],
  ['scale_function_tech_duration', 'ETechDuration'],
]);

const CHANGE_BY_TYPE: ReadonlyMap<string, TierChange['change']> = new Map([
  ['', 'add'],
  ['EAddToBase', 'add'],
  ['EAddToScale', 'addToScale'],
  ['EMultiplyScale', 'multiplyScale'],
  ['EMultiplyBase', 'addPercent'],
]);

const TIERS: readonly Tier[] = [1, 2, 3];

export const tidy = (value: number, decimals = 5): number => Number(value.toFixed(decimals));

export function toNumber(raw: string | number | null | undefined): number {
  const value = Number.parseFloat(String(raw ?? ''));
  return Number.isNaN(value) ? 0 : tidy(value);
}

function scalingOf({ scale_function }: Property): Scaling | undefined {
  const stats = scale_function?.scaling_stats ?? [];
  const stat =
    scale_function?.specific_stat_scale_type ?? STAT_BY_FUNCTION.get(scale_function?.class_name ?? '') ?? stats[0] ?? '';
  if (stat === 'ELevelUpBoons' && stats.includes('EWeaponDamageScale')) return 'boonsThenGunDamage';
  return SCALING_BY_STAT.get(stat);
}

const addedScalingOf = ({ upgrade_type, scale_stat_filter }: Change): Scaling | undefined =>
  upgrade_type === 'EAddToScale' ? SCALING_BY_STAT.get(scale_stat_filter ?? 'ETechPower') : undefined;

const isShare = (change: TierChange['change']): boolean => change === 'multiplyScale' || change === 'addPercent';

interface Lookup {
  from: Source;
  name: string;
  times?: number;
}

const isNumber = (raw: string | number | null | undefined): boolean => !Number.isNaN(Number.parseFloat(String(raw ?? '')));

const changesOf = ({ from, name }: Lookup) =>
  TIERS.flatMap((tier) =>
    (from.upgrades[tier - 1]?.property_upgrades ?? [])
      .filter((change) => isSameName(change.name, name))
      .map((change) => ({ tier, change })),
  );

export function numbersOf({ from, name }: Lookup): number[] {
  const property = findProperty(from, name)?.property;
  const raw = [property?.value, property?.scale_function?.stat_scale, ...changesOf({ from, name }).map(({ change }) => change.bonus)];
  return raw.map(toNumber);
}

export function readAmount({ from, name, times = 1 }: Lookup): Amount | undefined {
  const found = findProperty(from, name);
  if (!found || !isNumber(found.property.value)) return undefined;
  const changes = changesOf({ from, name });
  const scaling = scalingOf(found.property) ?? changes.flatMap(({ change }) => addedScalingOf(change) ?? [])[0];
  if (!scaling && toNumber(found.property.scale_function?.stat_scale) !== 0) return undefined;
  const upgrades = changes.flatMap(({ tier, change }): TierChange[] => {
    const kind = CHANGE_BY_TYPE.get(change.upgrade_type ?? '');
    return kind ? [{ tier, change: kind, by: tidy(toNumber(change.bonus) * (isShare(kind) ? 1 : times)) }] : [];
  });
  if (upgrades.length < changes.length) return undefined;
  return {
    base: tidy(toNumber(found.property.value) * times),
    ...(scaling && { scale: { with: scaling, by: tidy(toNumber(found.property.scale_function?.stat_scale) * times) } }),
    ...(upgrades.length > 0 && { upgrades }),
  };
}
