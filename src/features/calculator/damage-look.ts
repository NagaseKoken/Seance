import type { DamageType } from '@/damage/model';

export const DAMAGE_TYPES = ['gun', 'spirit', 'melee', 'pure'] as const satisfies readonly DamageType[];

export const DAMAGE_FILL = {
  gun: 'bg-weapon',
  spirit: 'bg-spirit',
  melee: 'bg-melee',
  pure: 'bg-cream',
} as const satisfies Record<DamageType, string>;

export const DAMAGE_TEXT = {
  gun: 'text-weapon',
  spirit: 'text-spirit',
  melee: 'text-melee',
  pure: 'text-cream',
} as const satisfies Record<DamageType, string>;

export const strongestType = (byType: Readonly<Record<DamageType, number>>): DamageType =>
  DAMAGE_TYPES.reduce((best, type) => (byType[type] > byType[best] ? type : best));
