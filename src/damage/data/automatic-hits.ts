import type { DamageType } from '../model';
import { inPlainTerms, toSentenceCase } from '@/catalog/wording';
import { toNumber } from './amounts';
import { findProperty, propertiesOf, type NamedProperty, type Source } from './source';
import type { WrittenBoost, WrittenHit } from './rules-schema';
import { strengthOf } from './stat-meanings';

const TYPE_BY_CLASS: ReadonlyMap<string, DamageType> = new Map([
  ['tech_damage', 'spirit'],
  ['damage', 'spirit'],
  ['bullet_damage', 'gun'],
  ['melee_damage', 'melee'],
]);

const DURATIONS = ['AbilityDuration', 'AbilityChannelTime', 'DebuffDuration', 'DotDuration', 'BurnDuration'];
const NOT_A_HIT =
  /threshold|self|health drain|cost|npc|trooper|penalty|reduction|taken|deferred|returned|resist|on jump|per ?(?:kill|jump|stack|sprite|player|meter)/i;
const PER_SECOND = /\bDPS\b|^DPS|DPS$|per ?sec|\/ ?s\b/i;
const PER_TICK = /pulse|per (?:bite|tick)/i;
const EXTRA = /bonus|extra/i;
const PER_BULLET = /per ?bullet/i;
const LOWEST = /^min(?:imum)?(?=[A-Z ])/i;

const inWords = (name: string): string => name.replace(/(?<=[a-z])(?=[A-Z])/g, ' ');

const labelOf = ({ name, property }: NamedProperty): string => property.label ?? inWords(name);

const damageTypeOf = ({ property }: NamedProperty): DamageType | undefined =>
  property.provided_property_type ? undefined : TYPE_BY_CLASS.get(property.css_class ?? '');

function healthShareOf(found: NamedProperty): 'current' | 'max' | 'missing' | undefined {
  if (!found.property.postfix?.includes('%')) return undefined;
  const words = `${found.name} ${labelOf(found)} ${found.property.postfix}`.toLowerCase();
  if (!words.includes('health')) return undefined;
  if (words.includes('missing')) return 'missing';
  return words.includes('max') ? 'max' : 'current';
}

function secondsOf({ from, name }: { from: Source; name: string }): string | undefined {
  const lasting = propertiesOf(from).filter(
    (found) => /(?:Duration|Lifetime|ChannelTime)$/i.test(found.name) && strengthOf({ from, found }).value > 0,
  );
  const topic = name.replace(/(?:Damage|DPS).*$/, '');
  const candidates = [
    lasting.find((found) => topic && found.name.startsWith(topic)),
    ...DURATIONS.map((duration) => lasting.find((found) => found.name === duration)),
    lasting.find((found) => /damage|dot|burn|bleed|aura|pulse|lifetime/i.test(found.name)),
  ];
  return candidates.find((found) => found !== undefined)?.name;
}

const tickOf = (from: Source): string | undefined =>
  propertiesOf(from).find(({ name, property }) => /(?:TickRate|Interval)$/.test(name) && toNumber(property.value) > 0)?.name;

const isMeasuredDamage = (found: NamedProperty): boolean => {
  const words = `${found.name} ${labelOf(found)}`;
  const isPlainNumber = !/[%x]/.test(found.property.postfix ?? '');
  return !NOT_A_HIT.test(words) && !/(?:Duration|Time|Radius|Count|Max)$/.test(found.name) && (isPlainNumber || healthShareOf(found) !== undefined);
};

const damagePropertiesOf = (from: Source): NamedProperty[] => {
  const damaging = propertiesOf(from).filter(
    (found) => damageTypeOf(found) && isMeasuredDamage(found) && strengthOf({ from, found }).value > 0,
  );
  return damaging.filter(
    ({ name }) => !LOWEST.test(name) || !damaging.some((other) => other.name === name.replace(LOWEST, 'Max')),
  );
};

const isPerBullet = (found: NamedProperty): boolean => PER_BULLET.test(`${found.name} ${labelOf(found)}`);

const firstSet = ({ from, names }: { from: Source; names: readonly string[] }): string | undefined =>
  names.find((name) => toNumber(findProperty(from, name)?.property.value) > 0);

type Trigger = NonNullable<WrittenHit['trigger']>;

function overTimeOf({ from, found }: { from: Source; found: NamedProperty }): WrittenHit['overTime'] {
  const every = tickOf(from);
  const words = `${found.name} ${labelOf(found)} ${found.property.postfix ?? ''}`;
  const isPerSecond = PER_SECOND.test(words);
  const isRepeated = isPerSecond || (every !== undefined && PER_TICK.test(words));
  const seconds = isRepeated ? secondsOf({ from, name: found.name }) : undefined;
  return seconds === undefined ? undefined : { seconds, every: every ?? 1, isPerSecond };
}

const isExtra = (found: NamedProperty): boolean =>
  EXTRA.test(`${found.name} ${labelOf(found)}`) && healthShareOf(found) === undefined;

export function readHits({ from, triggerOf }: { from: Source; triggerOf: (name: string) => Trigger }): WrittenHit[] {
  const damaging = damagePropertiesOf(from).filter((found) => !isPerBullet(found));
  const timesUsed = Map.groupBy(damaging, labelOf);
  return damaging.map((found) => {
    const trigger = triggerOf(found.name);
    const cooldown = trigger === 'cast' ? undefined : firstSet({ from, names: ['ProcCooldown', 'AbilityCooldown'] });
    const chancePercent = trigger === 'cast' ? undefined : firstSet({ from, names: ['ProcChance'] });
    const share = healthShareOf(found);
    const overTime = overTimeOf({ from, found });
    const { fromTier } = strengthOf({ from, found });
    const isLabelShared = (timesUsed.get(labelOf(found))?.length ?? 0) > 1;
    return {
      label: toSentenceCase(inPlainTerms(isLabelShared ? inWords(found.name) : labelOf(found))),
      type: damageTypeOf(found) ?? 'spirit',
      trigger,
      ...(share ? { healthShare: { percent: found.name, of: share } } : { flat: found.name }),
      ...(overTime && { overTime }),
      ...(fromTier && { fromTier }),
      ...(isExtra(found) && !damaging.every(isExtra) && { isOnByDefault: false }),
      ...(cooldown && { cooldown }),
      ...(chancePercent && { chancePercent }),
    };
  });
}

export const readPerBulletDamage = ({ from, when }: { from: Source; when: string }): WrittenBoost[] =>
  damagePropertiesOf(from)
    .filter(isPerBullet)
    .map((found) => ({
      stat: damageTypeOf(found) === 'gun' ? 'gunDamagePerBullet' : 'spiritDamagePerBullet',
      amount: found.name,
      when,
    }));
