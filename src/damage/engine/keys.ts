const ITEM = 'item:';
const ABILITY = 'ability:';

export const itemKey = (id: number): string => `${ITEM}${id}`;
export const abilityKey = (id: number): string => `${ABILITY}${id}`;
export const switchKey = (source: string, when: string | null): string => `${source}:when:${when ?? ''}`;
export const hitKey = (source: string, hit: string): string => `${source}:hit:${hit}`;
export const counterKey = (source: string, counter: string): string => `${source}:count:${counter}`;

export const keepItemKeys = <T>(record: Readonly<Record<string, T>>): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => key.startsWith(ITEM)));
