import plainDescriptions from './plain-descriptions.json';
import type { OfficialWording } from './tooltip';
import { inPlainTerms, toLowerWords } from './wording';

interface PlainDescription extends OfficialWording {
  plain: string;
}

const plainByName: ReadonlyMap<string, PlainDescription> = new Map(Object.entries(plainDescriptions));
const inWords = new Intl.ListFormat('en');

const isSame = (a: OfficialWording, b: OfficialWording): boolean =>
  a.text === b.text && a.labels.join('\n') === b.labels.join('\n');

export function describe({ name, official }: { name: string; official: OfficialWording }): string {
  const written = plainByName.get(name);
  if (written && isSame(written, official)) return written.plain;
  if (official.text) return official.text;
  return `Changes ${inWords.format(official.labels.map((label) => toLowerWords(inPlainTerms(label))))}.`;
}
