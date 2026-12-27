import { inPlainTerms, toSentenceCase } from '@/catalog/wording';
import type { Property } from './schema';

const SMALLEST_REAL_AMOUNT = 0.05;

type Raw = string | number | null | undefined;

const tidy = (amount: number): number => Number(amount.toFixed(Math.abs(amount) < 10 ? 2 : 1));

export function readAmount(raw: Raw): number {
  const amount = Number.parseFloat(String(raw ?? ''));
  return Number.isNaN(amount) || Math.abs(amount) < SMALLEST_REAL_AMOUNT ? 0 : tidy(amount);
}

export const tidyDecimals = (text: string): string =>
  text.replace(/\d+\.\d+/g, (decimal) => String(tidy(Number(decimal))));

const isSlow = ({ css_class, label }: Property): boolean =>
  css_class === 'slow' && /Move Speed|Movement Slow/.test(label ?? '');

export interface Measure {
  sign: '+' | '-' | '';
  amount: number;
  unit: string;
  label: string;
}

const LABEL_FIXES: readonly (readonly [RegExp, string])[] = [
  [/^Bonus /, ''],
  [/\bDPS\b/, 'Damage Per Second'],
  [/\bHP\b/, 'Health'],
  [/\bAmp\b/, 'Boost'],
  [/\bMovespeed\b/, 'Move Speed'],
];

const PER = /^(%?)\s*\/\s*(\w+)$/;

function readUnit({ postfix, css_class, label }: Property): { unit: string; per: string } {
  const unit = (postfix ?? '').trim();
  const [, percent, per] = PER.exec(unit) ?? [];
  if (per) return { unit: percent ?? '', per: per === 's' ? ' per second' : ` per ${per}` };
  if (unit === '% DPS') return { unit: '%', per: ' per second' };
  if (unit === '% Max Health') return { unit: '%', per: ' of max health' };
  if (unit === '%' && /damage/.test(css_class ?? '') && / Health$/.test(label ?? '')) return { unit, per: ' as damage' };
  return { unit: unit === 'm' && css_class === 'move_speed' ? 'm/s' : unit, per: '' };
}

function signOf(property: Property, amount: number): Measure['sign'] {
  if (/ Penalty$/.test(property.label ?? '')) return '';
  if (amount < 0 || property.prefix === '-') return '-';
  return property.prefix ? '+' : '';
}

export function measure(property: Property, raw: Raw = property.value): Measure | undefined {
  const amount = readAmount(raw);
  if (amount === 0 || !property.label) return undefined;
  const { unit, per } = readUnit(property);
  const slow = isSlow(property);
  const sign = slow ? '' : signOf(property, amount);
  const label = LABEL_FIXES.reduce((text, [term, plain]) => text.replace(term, plain), property.label);
  const plain = inPlainTerms(sign === '-' ? label.replace(/ Reduction$/, '') : label);
  return {
    sign,
    amount: Math.abs(amount),
    unit,
    label: toSentenceCase(slow ? plain.replace(/Move Speed|Movement Slow/, 'Slow') : plain) + (plain.toLowerCase().includes(per.trim()) ? '' : per),
  };
}

export const formatMeasure = ({ sign, amount, unit }: Measure): string => `${sign}${amount}${unit}`;
