import { z } from 'zod';
import { parseItems, readableItems } from '@/catalog/parse';
import type { Kind } from '@/catalog/schema';
import type { ItemRules } from '../model';
import { readHits, readPerBulletDamage } from './automatic-hits';
import { findSharedNames } from './fingerprint';
import { fillIn, writtenRules, type WrittenRules } from './rules-schema';
import { readSourceRules } from './read-source-rules';
import type { Rulebook, RulebookEntry } from './rulebook';
import { findProperty, isSameName, propertiesOf, source, type NamedProperty, type Source } from './source';
import { readAlwaysOn, readConditional } from './stat-meanings';

const soldItem = source.extend({ id: z.number() }).transform((found) => ({ ...found, upgrades: [] }));

type Section = 'innate' | 'active' | 'passive';

function sectionOf({ from, name }: { from: Source; name: string }): Section | undefined {
  const section = from.tooltip_sections.find(({ section_attributes }) =>
    section_attributes.some((part) =>
      [...part.elevated_properties, ...part.important_properties, ...part.properties].some((listed) => isSameName(listed, name)),
    ),
  );
  if (!section) return undefined;
  const type = section.section_type;
  return type === 'innate' || type === 'active' ? type : 'passive';
}

const namesUsedBy = ({ boosts, counters }: WrittenRules): string[] =>
  [...boosts.map(({ amount }) => amount), ...counters.flatMap(({ gives }) => gives?.amount ?? [])].flatMap((amount) => {
    if (typeof amount === 'number') return [];
    return typeof amount === 'string' ? amount : amount.property;
  });

function findAlwaysOn({ from, entry }: { from: Source; entry: RulebookEntry | undefined }): NamedProperty[] {
  const used = entry ? namesUsedBy(entry) : [];
  return propertiesOf(from).filter((found) => {
    const section = sectionOf({ from, name: found.name });
    const isShown = entry ? section !== undefined : section === 'innate';
    return isShown && readAlwaysOn(found).length > 0 && !used.some((name) => isSameName(name, found.name));
  });
}

const WHEN = { innate: null, active: 'item active', passive: 'while its effect is active' } as const;

function readAutomatically({ from, kind, alwaysOn }: { from: Source; kind: Kind; alwaysOn: readonly NamedProperty[] }) {
  const isOnBullets = kind === 'weapon' || findProperty(from, 'ProcChance') !== undefined;
  const others = propertiesOf(from).filter(({ name }) => !alwaysOn.some((found) => found.name === name));
  return {
    hits: readHits({
      from,
      triggerOf: (name) => {
        if (sectionOf({ from, name }) === 'active') return 'cast';
        return isOnBullets ? 'bullet' : 'bigAbilityHit';
      },
    }),
    boosts: [
      ...others.flatMap((found) => {
        const section = sectionOf({ from, name: found.name });
        return section ? readConditional({ from, found, when: WHEN[section], isPassive: false }) : [];
      }),
      ...readPerBulletDamage({ from, when: WHEN[from.is_active_item ? 'active' : 'passive'] }),
    ],
  };
}

export function readItems({ upgrades, rulebook }: { upgrades: unknown; rulebook: Rulebook['items'] }): ItemRules[] {
  const readable = readableItems(upgrades);
  const sources = new Map(
    readable.flatMap((entry) => {
      const { data } = soldItem.safeParse(entry);
      return data ? [[data.id, data] as const] : [];
    }),
  );
  const sharedNames = findSharedNames([...sources.values()]);

  return parseItems(readable).flatMap(({ id, slug, name, kind, price, description, icon }) => {
    const from = sources.get(id);
    if (!from) return [];
    const entry = rulebook[from.class_name];
    const alwaysOn = findAlwaysOn({ from, entry });
    const always = fillIn({ rules: writtenRules.parse({ boosts: alwaysOn.flatMap(readAlwaysOn) }), from });
    const { hits, boosts, counters, trust } = readSourceRules({
      from,
      entry,
      sharedNames,
      readAutomatically: () => readAutomatically({ from, kind, alwaysOn }),
    });
    return [{ id, slug, name, kind, price, description, icon, hits, boosts: [...always.boosts, ...boosts], counters, trust }];
  });
}
