import { z } from 'zod';
import type { Gun } from '../model';
import { tidy } from './amounts';
import { gunFactsOf, type GunFacts, type HeroFacts, type Rulebook } from './rulebook';
import type { ByClassName } from './source';

const UNITS_PER_METRE = 39.37;
const USUAL_HEADSHOT_MULTIPLIER = 1.65;

const optionalNumber = z.number().nullish().transform((value) => value ?? 0);

const rawGun = z.object({
  weapon_info: z.object({
    bullet_damage: z.number(),
    cycle_time: z.number().positive(),
    bullets: z.number().nullish(),
    clip_size: optionalNumber,
    reload_duration: optionalNumber,
    crit_bonus_start: z.number().nullish(),
    range: z.number().positive().nullish(),
    damage_falloff_start_range: optionalNumber,
    damage_falloff_end_range: optionalNumber,
    damage_falloff_end_scale: z.number().nullish(),
    burst_shot_count: optionalNumber,
    intra_burst_cycle_time: optionalNumber,
    reload_single_bullets: z.boolean().nullish(),
    reload_single_bullets_initial_delay: optionalNumber,
    max_spin_cycle_time: optionalNumber,
  }),
});

export interface GunGrowth {
  damagePerBoon: number;
  altDamagePerBoon: number;
  damagePerSpirit: number;
  magazinePerSpirit: number;
  rangePerBoon: number;
}

type RawGun = z.infer<typeof rawGun>['weapon_info'];

const toMetres = (units: number): number => tidy(units / UNITS_PER_METRE, 1);

function headshotMultiplierOf({ raw, facts }: { raw: RawGun; facts: GunFacts }): number | null {
  if (facts.cannotHeadshot) return null;
  const bonus = (raw.crit_bonus_start || USUAL_HEADSHOT_MULTIPLIER) - 1;
  return 1 + bonus * (1 + facts.headshotBonusPercent / 100);
}

function toGun({ raw, facts, label, growth: { rangePerBoon, ...growth } }: {
  raw: RawGun;
  facts: GunFacts;
  label: string;
  growth: Pick<Gun, 'damagePerBoon' | 'damagePerSpirit' | 'magazinePerSpirit'> & Pick<GunGrowth, 'rangePerBoon'>;
}): Gun {
  const pellets = raw.bullets || 1;
  return {
    label,
    ...growth,
    damage: tidy(raw.bullet_damage, 4),
    pellets,
    pelletsOnOneTarget: facts.pelletsOnOneTarget ?? pellets,
    secondsBetweenShots: tidy(raw.max_spin_cycle_time || raw.cycle_time, 4),
    burst:
      raw.burst_shot_count > 1
        ? { shots: raw.burst_shot_count, secondsBetween: tidy(raw.intra_burst_cycle_time, 4) }
        : null,
    magazine: raw.clip_size,
    ammoPerShot: facts.ammoPerShot,
    reloadSeconds: tidy(raw.reload_duration, 4),
    reloadsOneByOne: raw.reload_single_bullets ? { firstDelay: tidy(raw.reload_single_bullets_initial_delay, 4) } : null,
    headshotMultiplier: headshotMultiplierOf({ raw, facts }),
    range: raw.range ? { metres: toMetres(raw.range), perBoon: toMetres(rangePerBoon) } : null,
    falloff: {
      startMetres: toMetres(raw.damage_falloff_start_range),
      endMetres: toMetres(raw.damage_falloff_end_range),
      endShare: tidy(raw.damage_falloff_end_scale ?? 1, 4),
      stopsAtEnd: facts.stopsAtFalloffEnd,
    },
  };
}

export function readGuns({ primary, secondary, extraGuns, growth, weapons, guns }: {
  primary: string;
  secondary: string | null | undefined;
  extraGuns: HeroFacts['extraGuns'];
  growth: GunGrowth;
  weapons: ByClassName;
  guns: Rulebook['notInTheApi']['guns'];
}): [Gun, ...Gun[]] | undefined {
  const { altDamagePerBoon, damagePerBoon, damagePerSpirit, magazinePerSpirit, rangePerBoon } = growth;
  const find = (weapon: string) => rawGun.safeParse(weapons.get(weapon)).data?.weapon_info;
  const main = find(primary);
  if (!main) return undefined;
  const others = [...(secondary ? [{ label: 'Alt fire', weapon: secondary }] : []), ...extraGuns];
  return [
    toGun({
      raw: main,
      facts: gunFactsOf({ guns, weapon: primary }),
      label: 'Gun',
      growth: { damagePerBoon, damagePerSpirit, magazinePerSpirit, rangePerBoon },
    }),
    ...others.flatMap(({ label, weapon, ...own }) => {
      const raw = find(weapon);
      if (!raw) return [];
      const facts = { ...gunFactsOf({ guns, weapon }), ...own };
      const gun = toGun({
        raw,
        facts,
        label,
        growth: { damagePerBoon: altDamagePerBoon, damagePerSpirit: 0, magazinePerSpirit, rangePerBoon },
      });
      return [own.damage === undefined ? gun : { ...gun, damage: own.damage }];
    }),
  ];
}
