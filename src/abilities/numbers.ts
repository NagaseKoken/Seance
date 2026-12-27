import type { Stat } from '@/catalog/schema';
import { formatMeasure, measure, readAmount, type Measure } from './amount';
import type { Property, RawAbility } from './schema';

const SUBJECTS = ['damage', 'healing', 'effect', 'status', 'distance', 'time', 'cooldown'] as const;
type Subject = (typeof SUBJECTS)[number];

const MOST_BEFORE_COOLDOWN = 3;
const NEAREST_REAL_RANGE = 2;
const FARTHEST_REAL_RANGE = 100;
const SHORTEST_REAL_DURATION = 0.5;

const STATUS_LABELS: ReadonlyMap<string, string> = new Map([
  ['StatusEffectStun', 'Stun'],
  ['StatusEffectEMP', 'Silence'],
  ['StatusEffectSilence', 'Silence'],
  ['StatusEffectDisarmed', 'Disarm'],
  ['StatusEffectImmobilize', 'Held in place'],
  ['StatusEffectPetrify', 'Turned to stone'],
  ['StatusEffectUnstoppable', 'Unstoppable'],
]);

interface Figure {
  subject: Subject;
  label: string;
  value: string;
}

function subjectOf({ css_class }: Property, { unit, label }: Measure): Subject {
  if (/cooldown/i.test(label)) return 'cooldown';
  if (unit === 's') return 'time';
  if (unit === 'm') return 'distance';
  if (/healing|barrier/.test(css_class ?? '') || /shield|heal(?!th)/i.test(label)) return 'healing';
  if (/damage/i.test(label) && !/penalty|reduction|taken|boost|deferred|for max/i.test(label)) return 'damage';
  return 'effect';
}

function figureOf(property: Property | undefined): Figure | undefined {
  const found = property && measure(property);
  const isLengthBelowZero = found?.sign === '-' && /^[ms]$/.test(found.unit);
  const isCountOfOne = found?.amount === 1 && found.unit === '';
  if (!found || isLengthBelowZero || isCountOfOne) return undefined;
  return { subject: subjectOf(property, found), label: found.label, value: formatMeasure(found) };
}

function statusOf(name: string, duration: Property | undefined): Figure | undefined {
  const label = STATUS_LABELS.get(name);
  const seconds = readAmount(duration?.value);
  return label && seconds > 0 ? { subject: 'status', label, value: `${seconds}s` } : undefined;
}

function joinExtremes(figures: readonly Figure[]): Figure[] {
  const matching = (figure: Figure, from: RegExp, to: string) =>
    from.test(figure.label)
      ? figures.find(({ label }) => new RegExp(`^${to}(?:imum)? `, 'i').test(label) && restOf(label) === restOf(figure.label))
      : undefined;
  const restOf = (label: string) => label.replace(/^(?:min|max)(?:imum)? /i, '');
  return figures.flatMap((figure) => {
    if (matching(figure, /^max(?:imum)? /i, 'min')) return [];
    const highest = matching(figure, /^min(?:imum)? /i, 'max');
    if (!highest) return [figure];
    const rest = restOf(figure.label);
    const value = figure.value === highest.value ? figure.value : `${Number.parseFloat(figure.value)} to ${highest.value}`;
    return [{ ...figure, label: rest.charAt(0).toUpperCase() + rest.slice(1), value }];
  });
}

const isPresent = (figure: Figure | undefined): figure is Figure => figure !== undefined;

function pickVaried({ headline, others }: { headline: readonly Figure[]; others: readonly Figure[] }): Figure[] {
  const candidates = [...headline, ...others].filter(({ subject }) => subject !== 'cooldown');
  const firstOfEach = [...Map.groupBy(candidates, ({ subject }) => subject).values()].flatMap(([first]) => first ?? []);
  const labels = new Set(firstOfEach.map(({ label }) => label));
  const more = headline.filter(({ label, subject }) => subject !== 'cooldown' && !labels.has(label));
  return [...firstOfEach, ...more].slice(0, MOST_BEFORE_COOLDOWN);
}

export function readNumbers({ properties, tooltip_details }: RawAbility): Stat[] {
  const { info_sections, additional_header_properties } = tooltip_details;
  const figureFor = (name: string) => figureOf(properties[name]);
  const headline = info_sections
    .flatMap(({ properties_block }) => properties_block.flatMap((block) => block.properties))
    .map(({ important_property: name, status_effect_value: duration }) => {
      if (!name) return undefined;
      return STATUS_LABELS.has(name) ? statusOf(name, properties[duration ?? '']) : figureFor(name);
    })
    .filter(isPresent);
  const { AbilityCastRange: range, AbilityDuration: duration } = properties;
  const reach = readAmount(range?.value);
  const others = [
    ...additional_header_properties.map(figureFor),
    reach >= NEAREST_REAL_RANGE && reach <= FARTHEST_REAL_RANGE ? figureOf(range) : undefined,
    figureFor('Radius'),
    readAmount(duration?.value) >= SHORTEST_REAL_DURATION ? figureOf(duration) : undefined,
    ...info_sections.flatMap(({ basic_properties }) => basic_properties.map(figureFor)),
  ].filter(isPresent);
  const cooldown =
    figureFor('AbilityCooldown') ?? [...headline, ...others].find(({ subject }) => subject === 'cooldown');

  return [...pickVaried({ headline: joinExtremes(headline), others }), ...(cooldown ? [cooldown] : [])]
    .toSorted((a, b) => SUBJECTS.indexOf(a.subject) - SUBJECTS.indexOf(b.subject))
    .map(({ label, value }) => ({ label, value }));
}
