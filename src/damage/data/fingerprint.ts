import { createHash } from 'node:crypto';
import { toPlainText } from '@/catalog/plain-text';
import { propertiesOf, type Source } from './source';

const NEARLY_EVERY = 0.75;

export function findSharedNames(sources: readonly Source[]): ReadonlySet<string> {
  const names = sources.flatMap((from) => propertiesOf(from).map(({ name }) => name));
  const uses = Map.groupBy(names, (name) => name);
  return new Set([...uses].filter(([, found]) => found.length > sources.length * NEARLY_EVERY).map(([name]) => name));
}

const withoutNumbers = (html: string): string =>
  toPlainText(html)
    .replace(/[+-]?\d+(?:\.\d+)?/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

function wordsOf({ description, tooltip_sections, tooltip_details }: Source): string[] {
  const texts = Object.entries(description ?? {})
    .filter(([part]) => part !== 'quip')
    .map(([, text]) => text);
  const tooltips = [
    ...tooltip_sections.flatMap(({ section_attributes }) => section_attributes),
    ...(tooltip_details?.info_sections ?? []),
  ].map(({ loc_string }) => loc_string);
  return [...new Set([...texts, ...tooltips].map((text) => withoutNumbers(text ?? '')).filter(Boolean))].toSorted();
}

export function fingerprintOf({ from, sharedNames }: { from: Source; sharedNames: ReadonlySet<string> }): string {
  const names = propertiesOf(from)
    .map(({ name }) => name)
    .filter((name) => !sharedNames.has(name))
    .toSorted();
  const upgraded = from.upgrades.map(({ property_upgrades }) => property_upgrades.map(({ name }) => name).toSorted());
  return createHash('sha256')
    .update(JSON.stringify([names, upgraded, wordsOf(from)]))
    .digest('hex')
    .slice(0, 8);
}
