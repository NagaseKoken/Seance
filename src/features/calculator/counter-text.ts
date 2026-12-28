import type { CounterControl } from '@/damage/fight';
import type { Stat } from '@/damage/model';
import { oneDecimal } from './number-text';

const STAT_NAMES: ReadonlyMap<string, { name: string; unit: '' | '%' }> = new Map<Stat, { name: string; unit: '' | '%' }>([
  ['gunDamage', { name: 'gun damage', unit: '%' }],
  ['closeGunDamage', { name: 'close range gun damage', unit: '%' }],
  ['farGunDamage', { name: 'long range gun damage', unit: '%' }],
  ['gunDamagePerBullet', { name: 'damage per bullet', unit: '' }],
  ['spiritDamagePerBullet', { name: 'spirit damage per bullet', unit: '' }],
  ['fireRate', { name: 'fire rate', unit: '%' }],
  ['ammo', { name: 'ammo', unit: '%' }],
  ['ammoFlat', { name: 'ammo', unit: '' }],
  ['reload', { name: 'reload time', unit: '%' }],
  ['falloffRange', { name: 'gun range', unit: '%' }],
  ['spirit', { name: 'spirit power', unit: '' }],
  ['spiritPercent', { name: 'spirit power', unit: '%' }],
  ['spiritDamage', { name: 'spirit damage', unit: '%' }],
  ['allDamage', { name: 'damage', unit: '%' }],
  ['damageTaken', { name: 'damage taken', unit: '%' }],
  ['meleeDamage', { name: 'melee damage', unit: '%' }],
  ['health', { name: 'health', unit: '' }],
  ['healthPercent', { name: 'health', unit: '%' }],
  ['baseHealthPercent', { name: 'base health', unit: '%' }],
  ['bulletResist', { name: 'bullet resist', unit: '%' }],
  ['spiritResist', { name: 'spirit resist', unit: '%' }],
  ['meleeResist', { name: 'melee resist', unit: '%' }],
  ['shield', { name: 'shield', unit: '' }],
  ['abilityDuration', { name: 'ability duration', unit: '%' }],
]);

function gainText({ count, gives, usedBy }: CounterControl): string {
  const stat = gives && STAT_NAMES.get(gives.stat);
  if (!stat) return `Used by ${usedBy}`;
  if (count === 0) return 'None counted yet';
  return `${gives.amount > 0 ? '+' : ''}${oneDecimal(gives.amount)}${stat.unit} ${stat.name}`;
}

export const counterText = (counter: CounterControl): string =>
  counter.max === null ? gainText(counter) : `${gainText(counter)}, up to ${counter.max}`;
