import { z } from 'zod';
import type { Ability } from '.';
import { readNumbers } from './numbers';
import { heroSignatures, rawAbility } from './schema';
import { findProperNouns, readDescription, readUpgrades } from './text';

const entries = z.array(z.unknown());
const playable = z.object({ player_selectable: z.literal(true), disabled: z.literal(false).nullish() });
const named = z.object({ class_name: z.string() });

export function parseAbilities(response: { heroes: unknown; abilities: unknown }): Record<string, Ability[]> {
  const heroes = entries
    .parse(response.heroes)
    .filter((entry) => playable.safeParse(entry).success)
    .flatMap((entry) => heroSignatures.safeParse(entry).data ?? []);
  const byClassName = new Map(
    entries.parse(response.abilities).flatMap((entry) => {
      const { data } = named.safeParse(entry);
      return data ? [[data.class_name, entry] as const] : [];
    }),
  );

  const signatures = heroes.flatMap(({ id, name, items }) => {
    const classNames = [items.signature1, items.signature2, items.signature3, items.signature4];
    const raws = classNames.flatMap((className) => rawAbility.safeParse(byClassName.get(className)).data ?? []);
    return raws.length === classNames.length ? [{ id, name, raws }] : [];
  });
  const properNouns = findProperNouns(signatures.flatMap(({ raws }) => raws));

  return Object.fromEntries(
    signatures.map(({ id, name, raws }) => {
      const names = [name, ...raws.map((raw) => raw.name), ...properNouns];
      return [
        id,
        raws.map((raw, index) => ({
          id: raw.id,
          name: raw.name,
          icon: raw.image_webp,
          description: readDescription(raw, names),
          stats: readNumbers(raw),
          upgrades: readUpgrades(raw, names),
          isUltimate: index === raws.length - 1,
        })),
      ];
    }),
  );
}
