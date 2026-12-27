import type { Kind } from '@/catalog/schema';

export const KIND_LABEL = { weapon: 'Weapon', vitality: 'Vitality', spirit: 'Spirit' } as const satisfies Record<Kind, string>;

export const KIND_COLOR = {
  weapon: 'text-weapon',
  vitality: 'text-vitality',
  spirit: 'text-spirit',
} as const satisfies Record<Kind, string>;
