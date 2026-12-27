import { toPlainText } from '@/catalog/plain-text';
import { formatMeasure, measure, tidyDecimals } from './amount';
import type { Upgrade } from '.';
import type { RawAbility } from './schema';

const LONGEST_DESCRIPTION = 185;
const TIERS = [1, 2, 3] as const;
const KEY = '\u2328';

const PLAIN_WORDS: readonly (readonly [RegExp, string])[] = [
  [/\bweapon damage\b/gi, 'gun damage'],
  [/\bbarrier(s?)\b/gi, 'shield$1'],
  [/\bDPS\b/g, 'damage per second'],
  [/\b(?:max|maximum) HP\b/gi, 'max health'],
  [/\bHP\b/g, 'health'],
  [/\bNPC(s?)\b/g, 'creature$1'],
  [/\bnon-ult\b/gi, 'non-ultimate'],
  [/\bAmp\b/g, 'boost'],
  [/\bmovespeed\b/gi, 'move speed'],
  [/\bOnCast\b/g, 'On cast'],
];

const inPlainWords = (text: string): string =>
  PLAIN_WORDS.reduce((words, [term, plain]) => words.replace(term, plain), text);

const startSentences = (text: string): string =>
  text.replace(/(?:^|(?<=[.!?] ))[a-z]/g, (letter) => letter.toUpperCase());

const withKeysMarked = (html: string): string =>
  html
    .replace(/&amp;/g, '&')
    .replace(/ ?\((?: ?\w){4,} ?\)/g, (aside) => (/(?: \w){4}/.test(aside) ? '' : aside))
    .replace(/<svg[^>]*fill="none"[\s\S]*?<\/svg>/g, KEY)
    .replace(/(?<=[a-z,])(?=<(?:span|img))/g, ' ');

const linesOf = (html: string): string[] =>
  withKeysMarked(html)
    .split(/<br\s*\/?>/)
    .map(toPlainText)
    .filter(Boolean);

const sentencesOf = (html: string): string[] =>
  linesOf(html)
    .map((line) => line.replace(/^(?:Active|Passive|Innate): */i, ''))
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((sentence) => sentence.replace(/\s+(?=[.,!?])/g, ''))
    .filter((sentence) => sentence && !sentence.includes(KEY) && !/\[\w+\]/.test(sentence))
    .map((sentence) => (/[.!?]$/.test(sentence) ? sentence : `${sentence}.`));

export function readDescription({ description, tooltip_details }: RawAbility, names: readonly string[]): string {
  const sources = [
    description.desc,
    description.active,
    ...tooltip_details.info_sections.map((section) => section.loc_string),
    description.passive,
  ];
  const [first, ...rest] =
    sources.map((source) => (source && !source.startsWith('#') ? sentencesOf(source) : [])).find((found) => found.length > 0) ?? [];
  if (!first) return '';
  const next = rest[0];
  const text = next && first.length + next.length < LONGEST_DESCRIPTION ? `${first} ${next}` : first;
  return startSentences(toLowerWordsExcept(inPlainWords(tidyDecimals(text)), names));
}

const escapeForPattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function toLowerWordsExcept(text: string, names: readonly string[]): string {
  const word = new RegExp(`${names.map((name) => `\\b${escapeForPattern(name)}\\b`).join('|')}|[A-Za-z]+`, 'g');
  return text.replace(word, (found) => (names.includes(found) || /[A-Z].*[A-Z]/.test(found) ? found : found.toLowerCase()));
}

export function findProperNouns(raws: readonly RawAbility[]): string[] {
  const texts = raws.map(({ description }) => linesOf(description.desc ?? '').join('. '));
  const labels = raws.flatMap(({ properties }) => Object.values(properties).map(({ label }) => label?.toLowerCase() ?? ''));
  const everyday = new Set([...texts, ...labels].flatMap((text) => text.match(/\b[a-z]+\b/g) ?? []));
  const capitalized = texts.flatMap((text) => text.match(/(?<=[a-z,] )[A-Z][a-z]+\b/g) ?? []);
  return [...new Set(capitalized)].filter((word) => !everyday.has(word.toLowerCase()));
}

const tidyUpgrade = (text: string): string =>
  tidyDecimals(text)
    .replace(/(\d)ss\b/g, '$1s')
    .replace(/\/ per /gi, ' per ')
    .replace(/\bby [+-](?=\d)/gi, 'by ')
    .replace(/\+(?=\d+% more\b)/g, '')
    .replace(/(-\d+)(?= cooldown)/gi, '$1s')
    .replace(/\s+(?=[:,])/g, '')
    .replace(/(\d) (?=[ms]\b)/g, '$1')
    .replace(/[.,&\s]+$/, '');

const inWords = (name: string): string => name.replace(/(?<=[a-z])(?=[A-Z])/g, ' ');

function describeChanges({ properties, upgrades }: RawAbility, tier: number): string {
  const changes = upgrades[tier - 1]?.property_upgrades ?? [];
  return changes
    .flatMap(({ name, bonus, upgrade_type }) => {
      if (upgrade_type) return [];
      const property = properties[name];
      const found = measure({ ...property, prefix: null, label: property?.label ?? inWords(name) }, bonus);
      if (!found) return [];
      const label = found.label.replace(/^Lasts$/, 'Duration');
      return `${formatMeasure({ ...found, sign: found.sign || '+' })} ${found.amount === 1 ? label.replace(/s$/, '') : label}`;
    })
    .join(', ');
}

export function readUpgrades(raw: RawAbility, names: readonly string[]): Upgrade[] {
  return TIERS.flatMap((tier) => {
    const written = linesOf(raw.description[`t${tier}_desc`] ?? '').map(tidyUpgrade).filter(Boolean).join(', ');
    const text = written || describeChanges(raw, tier);
    if (!text) return [];
    const worded = startSentences(toLowerWordsExcept(inPlainWords(text), names)).replace(/ & (?=[a-z\d+-])/g, ' and ');
    return [{ tier, text: worded }];
  });
}
