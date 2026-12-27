import { z } from 'zod';
import { toPlainText } from './plain-text';
import type { Stat } from './schema';
import { inPlainTerms, toSentenceCase } from './wording';

const property = z.object({
  value: z.union([z.string(), z.number()]).nullish(),
  label: z.string().nullish(),
  prefix: z.string().nullish(),
  postfix: z.string().nullish(),
  css_class: z.string().nullish(),
  provided_property_type: z.string().nullish(),
  usage_flags: z.array(z.string()).nullish(),
  negative_attribute: z.boolean().nullish(),
  conditional: z.string().nullish(),
});

const propertyNames = z
  .array(z.string())
  .nullish()
  .transform((names) => names ?? []);

const sectionPart = z.object({
  loc_string: z.string().nullish(),
  elevated_properties: propertyNames,
  important_properties: propertyNames,
  properties: propertyNames,
});

export const tooltipShape = {
  is_active_item: z.boolean(),
  description: z.record(z.string(), z.string().nullish()).nullish(),
  properties: z.record(z.string(), property),
  tooltip_sections: z.array(z.object({ section_type: z.string().nullish(), section_attributes: z.array(sectionPart) })),
};

type Property = z.infer<typeof property>;
type Tooltip = z.infer<z.ZodObject<typeof tooltipShape>>;

interface Line {
  name: string;
  property: Property;
  section: 'innate' | 'active' | 'passive';
  isHeadline: boolean;
}

const COOLDOWNS = ['AbilityCooldown', 'AbilityChargeUpTime'];

const STATUS_DURATIONS = new Map([
  ['StatusEffectStun', ['StunDuration']],
  ['StatusEffectEMP', ['SilenceDuration', 'AbilityDuration']],
]);

const sectionOf = (type: string | null | undefined): Line['section'] =>
  type === 'innate' || type === 'active' ? type : 'passive';

const amountOf = (property: Property | undefined): number => {
  const amount = Number.parseFloat(String(property?.value ?? ''));
  return Number.isNaN(amount) ? 0 : Number(amount.toFixed(2));
};

const linesOf = ({ tooltip_sections, properties }: Tooltip): Line[] =>
  tooltip_sections.flatMap(({ section_type, section_attributes }) =>
    section_attributes.flatMap((part) => {
      const headlines = [...part.elevated_properties, ...part.important_properties];
      return [...headlines, ...part.properties].flatMap((listed, index) => {
        const name = STATUS_DURATIONS.get(listed)?.find((duration) => amountOf(properties[duration]) > 0) ?? listed;
        const property = properties[name];
        return property ? [{ name, property, section: sectionOf(section_type), isHeadline: index < headlines.length }] : [];
      });
    }),
  );

const isShown = ({ property, section, isHeadline }: Line): boolean =>
  isHeadline ||
  section === 'innate' ||
  Boolean(property.provided_property_type) ||
  property.css_class === 'range' ||
  /(Duration|Chance)$/.test(property.label ?? '');

function isBonus({ name, property }: Line): boolean {
  if (property.prefix) return true;
  const type = property.provided_property_type;
  if (type) return Boolean(property.postfix) && !/_(RANGE|MULTIPLIER)$/.test(type);
  return name.includes('Bonus') && property.postfix === '%';
}

function signOf(line: Line): '+' | '-' | '' {
  if (line.property.prefix === '-' || amountOf(line.property) < 0) return '-';
  return isBonus(line) ? '+' : '';
}

function hitsEnemy(line: Line): boolean {
  const { property, section } = line;
  const flags = property.usage_flags ?? [];
  if (signOf(line) !== '-' || property.negative_attribute || flags.includes('IntrinsicallyProvidedInAbility')) return false;
  return section !== 'innate' || flags.some((flag) => flag.startsWith('Conditionally'));
}

function labelOf(line: Line, label: string): string {
  const { conditional } = line.property;
  const short = inPlainTerms(signOf(line) === '+' ? label.replace(/^Bonus /, '') : label);
  const situated = conditional?.endsWith('Range') ? `${short} ${conditional}` : short;
  return toSentenceCase(hitsEnemy(line) ? `Enemy ${situated}` : situated);
}

function valueOf(line: Line): string {
  const unit = (line.property.postfix ?? '').replace(/^ (?=(?:%|s|m)$)/, '');
  return `${signOf(line)}${Math.abs(amountOf(line.property))}${unit}`;
}

const WHEN = { innate: '', active: ' when used', passive: ' when triggered' } as const satisfies Record<Line['section'], string>;

export function readStats(tooltip: Tooltip): Stat[] {
  const lines = linesOf(tooltip).filter(
    (line) => isShown(line) && amountOf(line.property) !== 0 && !COOLDOWNS.includes(line.name),
  );
  const stats = [...Map.groupBy(lines, ({ name }) => name).values()].flatMap(([line]) =>
    line?.property.label ? [{ label: labelOf(line, line.property.label), value: valueOf(line), section: line.section }] : [],
  );
  const byLabel = Map.groupBy(stats, ({ label }) => label);
  return stats.map(({ label, value, section }) => ({
    label: (byLabel.get(label)?.length ?? 0) > 1 ? `${label}${WHEN[section]}` : label,
    value,
  }));
}

export function readCooldown(tooltip: Tooltip): number | null {
  const listed = new Set(linesOf(tooltip).map(({ name }) => name));
  const cooldown = COOLDOWNS.filter((name) => tooltip.is_active_item || listed.has(name))
    .map((name) => amountOf(tooltip.properties[name]))
    .find((seconds) => seconds > 0);
  return cooldown ?? null;
}

function officialTextOf({ description, tooltip_sections }: Tooltip): string {
  const parts = [
    ...Object.values(description ?? {}),
    ...tooltip_sections.flatMap(({ section_attributes }) => section_attributes.map((part) => part.loc_string)),
  ];
  return [...new Set(parts.map((part) => toPlainText(part ?? '')).filter(Boolean))].join(' ');
}

export interface OfficialWording {
  text: string;
  labels: string[];
}

export const readOfficialWording = (tooltip: Tooltip): OfficialWording => ({
  text: officialTextOf(tooltip),
  labels: [...new Set(linesOf(tooltip).flatMap(({ property }) => property.label ?? []))].toSorted(),
});
