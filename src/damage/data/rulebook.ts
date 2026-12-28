import { z } from 'zod';
import abilities from './rulebook/abilities.json';
import items from './rulebook/items.json';
import notInTheApi from './rulebook/not-in-the-api.json';
import { writtenRules } from './rules-schema';

const entry = writtenRules.extend({
  fingerprint: z.string(),
  writtenFor: z.record(z.string(), z.array(z.number())).default({}),
  isUnsure: z.boolean().default(false),
  note: z.string().nullable().default(null),
});

const gunFacts = z.object({
  headshotBonusPercent: z.number().default(0),
  cannotHeadshot: z.boolean().default(false),
  stopsAtFalloffEnd: z.boolean().default(false),
  pelletsOnOneTarget: z.number().optional(),
  ammoPerShot: z.number().default(1),
});

const extraGun = z.object({
  label: z.string(),
  weapon: z.string(),
  damage: z.number().optional(),
  ammoPerShot: z.number().exactOptional(),
});

const heroFacts = z.object({
  extraGuns: z.array(extraGun).default([]),
});

const rulebook = z.object({
  abilities: z.record(z.string(), entry),
  items: z.record(z.string(), entry),
  notInTheApi: z.object({
    startingSouls: z.number(),
    heroes: z.record(z.string(), heroFacts),
    guns: z.record(z.string(), gunFacts),
  }),
});

export type Rulebook = z.infer<typeof rulebook>;
export type RulebookEntry = z.infer<typeof entry>;
export type GunFacts = z.infer<typeof gunFacts>;
export type HeroFacts = z.infer<typeof heroFacts>;

export const readRulebook = (written: unknown): Rulebook => rulebook.parse(written);

export const checkedRulebook = readRulebook({ abilities, items, notInTheApi });

export const gunFactsOf = ({ guns, weapon }: { guns: Rulebook['notInTheApi']['guns']; weapon: string }): GunFacts =>
  guns[weapon] ?? gunFacts.parse({});

export const heroFactsOf = ({ heroes, hero }: { heroes: Rulebook['notInTheApi']['heroes']; hero: string }): HeroFacts =>
  heroes[hero] ?? heroFacts.parse({});
