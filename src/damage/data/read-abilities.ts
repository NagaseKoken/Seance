import { readUpgrades } from '@/abilities/text';
import { rawAbility, type RawAbility } from '@/abilities/schema';
import type { AbilityRules, FourAbilities } from '../model';
import { toNumber } from './amounts';
import { readHits, readPerBulletDamage } from './automatic-hits';
import { readSourceRules } from './read-source-rules';
import type { Rulebook } from './rulebook';
import { findProperty, isSameName, propertiesOf, source, type ByClassName, type Source } from './source';
import { readConditional } from './stat-meanings';

const TIERS = [1, 2, 3] as const;
const WHILE_ACTIVE = 'while its effect is active';

export interface FoundAbility {
  raw: RawAbility;
  from: Source;
}

export type FoundAbilities = readonly [FoundAbility, FoundAbility, FoundAbility, FoundAbility];

export function findAbilities({ classNames, abilities }: {
  classNames: readonly string[];
  abilities: ByClassName;
}): FoundAbilities | undefined {
  const [first, second, third, fourth] = classNames.map((className): FoundAbility | undefined => {
    const entry = abilities.get(className);
    const raw = rawAbility.safeParse(entry).data;
    const from = source.safeParse(entry).data;
    return raw && from && { raw, from };
  });
  return first && second && third && fourth && [first, second, third, fourth];
}

const cooldownOf = (from: Source): number => toNumber(findProperty(from, 'AbilityCooldown')?.property.value);

function hasCharges(from: Source): boolean {
  const isUpgraded = from.upgrades.some(({ property_upgrades }) =>
    property_upgrades.some(({ name }) => isSameName(name, 'AbilityCharges')),
  );
  return isUpgraded || toNumber(findProperty(from, 'AbilityCharges')?.property.value) > 1;
}

const readAutomatically = (from: Source) => ({
  hits: readHits({ from, triggerOf: () => 'cast' }),
  boosts: [
    ...propertiesOf(from).flatMap((found) =>
      readConditional({ from, found, when: WHILE_ACTIVE, isPassive: cooldownOf(from) === 0 }),
    ),
    ...readPerBulletDamage({ from, when: WHILE_ACTIVE }),
  ],
});

export function readAbilities({ found, names, rulebook, sharedNames }: {
  found: FoundAbilities;
  names: readonly string[];
  rulebook: Rulebook['abilities'];
  sharedNames: ReadonlySet<string>;
}): FourAbilities {
  const read = ({ raw, from }: FoundAbility): AbilityRules => {
    const upgrades = readUpgrades(raw, names);
    const [first, second, third] = TIERS.map((tier) => upgrades.find((upgrade) => upgrade.tier === tier)?.text ?? '');
    return {
      id: raw.id,
      name: raw.name,
      icon: raw.image_webp,
      isPassive: cooldownOf(from) === 0,
      hasCharges: hasCharges(from),
      upgrades: [first ?? '', second ?? '', third ?? ''],
      ...readSourceRules({ from, entry: rulebook[from.class_name], sharedNames, readAutomatically }),
    };
  };
  const [first, second, third, fourth] = found;
  return [read(first), read(second), read(third), read(fourth)];
}
