const comparable = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]/gu, '');

const spellingsOf = (name: string) => [comparable(name), comparable(name.replaceAll('&', 'and'))];

export type NameMatch = 'start' | 'inside';

export function matchName({ name, query }: { name: string; query: string }): NameMatch | null {
  const wanted = comparable(query);
  if (wanted === '') return null;
  const spellings = spellingsOf(name);
  if (spellings.some((spelling) => spelling.startsWith(wanted))) return 'start';
  return spellings.some((spelling) => spelling.includes(wanted)) ? 'inside' : null;
}
