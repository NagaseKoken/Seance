import { z } from 'zod';
import { heroSignatures } from '@/abilities/schema';
import { findProperNouns } from '@/abilities/text';
import { parseHeroes, readableHeroes } from '@/catalog/parse';
import type { HeroRules, Rules } from '../model';
import { tidy, toNumber } from './amounts';
import { findSharedNames } from './fingerprint';
import { findAbilities, readAbilities, type FoundAbilities } from './read-abilities';
import { readGuns } from './read-guns';
import { heroFactsOf, type Rulebook } from './rulebook';
import type { ByClassName } from './source';

const LEVEL_PREFIX = 'MODIFIER_VALUE_';

const startingStat = z.object({ value: z.number() });
const thresholds = z.array(z.object({ gold_threshold: z.number(), bonus: z.number() }));

const rawHero = z.object({
  id: z.number(),
  class_name: z.string(),
  items: heroSignatures.shape.items.extend({ weapon_primary: z.string(), weapon_secondary: z.string().nullish() }),
  starting_stats: z.object({
    max_health: startingStat,
    light_melee_damage: startingStat,
    heavy_melee_damage: startingStat,
    crit_damage_received_scale: startingStat.nullish(),
    bullet_armor_damage_reduction: startingStat.nullish(),
    tech_armor_damage_reduction: startingStat.nullish(),
  }),
  scaling_stats: z.record(z.string(), z.object({ scale: z.number() })),
  standard_level_up_upgrades: z.record(z.string(), z.number()),
});

const rawProgress = z.object({
  level_info: z.record(z.string(), z.object({ required_gold: z.number() })),
  cost_bonuses: z.object({ weapon: thresholds, vitality: thresholds, spirit: thresholds }),
});

type RawHero = z.infer<typeof rawHero>;

interface FoundHero {
  raw: RawHero;
  abilities: FoundAbilities;
}

const signaturesOf = ({ items }: RawHero): string[] => [items.signature1, items.signature2, items.signature3, items.signature4];

function statsOf(raw: RawHero) {
  const perBoon = (name: string): number => tidy(raw.standard_level_up_upgrades[`${LEVEL_PREFIX}${name}`] ?? 0);
  const perSpirit = (name: string): number => toNumber(raw.scaling_stats[name]?.scale);
  return {
    health: raw.starting_stats.max_health.value,
    lightMelee: raw.starting_stats.light_melee_damage.value,
    heavyMelee: raw.starting_stats.heavy_melee_damage.value,
    headshotBonusTaken: raw.starting_stats.crit_damage_received_scale?.value ?? 1,
    innate: {
      bulletResist: raw.starting_stats.bullet_armor_damage_reduction?.value ?? 0,
      spiritResist: raw.starting_stats.tech_armor_damage_reduction?.value ?? 0,
    },
    perBoon: {
      health: perBoon('BASE_HEALTH_FROM_LEVEL'),
      melee: perBoon('BASE_MELEE_DAMAGE_FROM_LEVEL'),
      spirit: perBoon('TECH_POWER'),
      bulletResist: perBoon('BULLET_ARMOR_DAMAGE_RESIST'),
      spiritResist: perBoon('TECH_RESIST'),
    },
    perSpirit: {
      bulletResist: perSpirit('EBulletArmorDamageReduction'),
      spiritResist: perSpirit('ETechArmorDamageReduction'),
      fireRate: perSpirit('EFireRate'),
      heavyMelee: perSpirit('EHeavyMeleeDamage'),
    },
    gunGrowth: {
      damagePerBoon: perBoon('BASE_BULLET_DAMAGE_FROM_LEVEL'),
      altDamagePerBoon: perBoon('BASE_BULLET_DAMAGE_FROM_LEVEL_ALT_FIRE'),
      damagePerSpirit: perSpirit('EBulletDamage'),
      magazinePerSpirit: perSpirit('EClipSize'),
      rangePerBoon: perBoon('BONUS_ATTACK_RANGE'),
    },
  };
}

export function readHeroes({ heroes, abilities, weapons, rulebook }: {
  heroes: unknown;
  abilities: ByClassName;
  weapons: ByClassName;
  rulebook: Rulebook;
}): HeroRules[] {
  const readable = readableHeroes(heroes);
  const found = new Map(
    readable.flatMap((entry): [number, FoundHero][] => {
      const raw = rawHero.safeParse(entry).data;
      const kit = raw && findAbilities({ classNames: signaturesOf(raw), abilities });
      return kit ? [[raw.id, { raw, abilities: kit }]] : [];
    }),
  );
  const kits = [...found.values()].flatMap((hero) => hero.abilities);
  const sharedNames = findSharedNames(kits.map(({ from }) => from));
  const properNouns = findProperNouns(kits.map(({ raw }) => raw));

  return parseHeroes(readable).flatMap((hero) => {
    const known = found.get(hero.id);
    if (!known) return [];
    const { raw } = known;
    const facts = heroFactsOf({ heroes: rulebook.notInTheApi.heroes, hero: raw.class_name });
    const { gunGrowth, ...stats } = statsOf(raw);
    const guns = readGuns({
      primary: raw.items.weapon_primary,
      secondary: raw.items.weapon_secondary,
      extraGuns: facts.extraGuns,
      growth: gunGrowth,
      weapons,
      guns: rulebook.notInTheApi.guns,
    });
    if (!guns) return [];
    const names = [hero.name, ...known.abilities.map((ability) => ability.raw.name), ...properNouns];
    return [
      {
        ...hero,
        ...stats,
        guns,
        abilities: readAbilities({ found: known.abilities, names, rulebook: rulebook.abilities, sharedNames }),
      },
    ];
  });
}

export function readProgress({ heroes, startingSouls }: {
  heroes: unknown;
  startingSouls: number;
}): Pick<Rules, 'soulsForLevel' | 'investment'> {
  const [found] = readableHeroes(heroes).flatMap((entry) => rawProgress.safeParse(entry).data ?? []);
  if (!found) throw new Error('Deadlock API returned no hero with levels and shop bonuses');
  const toSteps = (bonuses: z.infer<typeof thresholds>) => bonuses.map(({ gold_threshold, bonus }) => ({ souls: gold_threshold, bonus }));
  const { weapon, vitality, spirit } = found.cost_bonuses;
  return {
    soulsForLevel: Object.entries(found.level_info)
      .toSorted(([a], [b]) => Number(a) - Number(b))
      .map(([, { required_gold }], index) => (index === 0 ? 0 : required_gold + startingSouls)),
    investment: { weapon: toSteps(weapon), vitality: toSteps(vitality), spirit: toSteps(spirit) },
  };
}
