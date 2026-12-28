import { z } from 'zod';
import { toSlug } from '@/catalog/parse';
import { BOOST_TRIGGERS, HIT_TRIGGERS, SCOPES, STATS, type Amount } from '../model';
import { readAmount } from './amounts';
import type { Source } from './source';

const tier = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const side = z.enum(['self', 'enemy']);
const inWords = z.string().nullable().default(null);

function rulesWith<A extends z.ZodType, T extends z.ZodType>({ amount, tick }: { amount: A; tick: T }) {
  const factor = z.object({ kind: z.enum(['times', 'percent', 'percentOfBullet']), amount });
  const reach = z.object({ is: z.enum(['within', 'beyond']), metres: amount });
  const hit = z
    .object({
      label: z.string(),
      type: z.enum(['gun', 'spirit', 'melee', 'pure']),
      trigger: z.enum(HIT_TRIGGERS).default('cast'),
      flat: amount.exactOptional(),
      healthShare: z.object({ percent: amount, of: z.enum(['current', 'max', 'missing']) }).exactOptional(),
      factor: factor.exactOptional(),
      times: amount.exactOptional(),
      skipsFirst: z.boolean().exactOptional(),
      overTime: z
        .object({
          seconds: amount,
          every: tick,
          isPerSecond: z.boolean(),
          ramp: z.object({ seconds: amount, fromPercent: amount, toPercent: amount }).exactOptional(),
        })
        .exactOptional(),
      when: inWords,
      isOnByDefault: z.boolean().default(true),
      needsEnemyUnderHalfHealth: z.boolean().exactOptional(),
      counter: z.string().exactOptional(),
      fromTier: tier.exactOptional(),
      cooldown: amount.exactOptional(),
      chancePercent: amount.exactOptional(),
      threshold: amount.exactOptional(),
      usesBaseBullet: z.boolean().exactOptional(),
      onEveryBullet: z.boolean().exactOptional(),
      reach: reach.exactOptional(),
      cannotKill: z.boolean().exactOptional(),
    })
    .transform((found) => ({ id: toSlug(found.label), ...found }));
  const boost = z.object({
    stat: z.enum(STATS),
    amount,
    to: side.default('self'),
    trigger: z.enum(BOOST_TRIGGERS).default('switch'),
    scope: z.enum(SCOPES).default('everything'),
    when: inWords,
    isOnByDefault: z
      .object({ attacking: z.boolean(), defending: z.boolean() })
      .default({ attacking: true, defending: false }),
    factor: factor.exactOptional(),
    counter: z.string().exactOptional(),
    fromTier: tier.exactOptional(),
    reach: reach.exactOptional(),
  });
  const counter = z.object({
    id: z.string(),
    label: z.string(),
    max: amount.nullable(),
    start: z.number().default(0),
    gives: z.object({ stat: z.enum(STATS), amount, to: side.default('self') }).exactOptional(),
    fromTier: tier.exactOptional(),
  });
  return { hit, boost, counter };
}

const writtenAmount = z.union([z.string(), z.number(), z.object({ property: z.string(), times: z.number() })]);
type WrittenAmount = z.infer<typeof writtenAmount>;

const written = rulesWith({ amount: writtenAmount, tick: writtenAmount });

export const writtenRules = z.object({
  hits: z.array(written.hit).default([]),
  boosts: z.array(written.boost).default([]),
  counters: z.array(written.counter).default([]),
});

export type WrittenRules = z.infer<typeof writtenRules>;
export type WrittenHit = z.input<typeof written.hit>;
export type WrittenBoost = z.input<typeof written.boost>;

const FALLBACK_TICK_SECONDS = 0.5;

function lookUp({ amount, from }: { amount: WrittenAmount; from: Source }): Amount | undefined {
  if (typeof amount === 'number') return { base: amount };
  return typeof amount === 'string' ? readAmount({ from, name: amount }) : readAmount({ from, name: amount.property, times: amount.times });
}

function liveRulesOf(from: Source) {
  const amount = writtenAmount.transform((found, context): Amount => {
    const live = lookUp({ amount: found, from });
    if (live) return live;
    context.addIssue({ code: 'custom', message: `${from.class_name} has no ${JSON.stringify(found)}` });
    return z.NEVER;
  });
  return rulesWith({ amount, tick: amount.transform(({ base }) => base || FALLBACK_TICK_SECONDS) });
}

export function fillIn({ rules, from }: { rules: WrittenRules; from: Source }) {
  const live = liveRulesOf(from);
  const counters = rules.counters.flatMap((rule) => live.counter.safeParse(rule).data ?? []);
  const isCounted = ({ counter }: { counter?: string }): boolean =>
    counter === undefined || counters.some(({ id }) => id === counter);
  const hits = rules.hits.flatMap((rule) => live.hit.safeParse(rule).data ?? []).filter(isCounted);
  const boosts = rules.boosts.flatMap((rule) => live.boost.safeParse(rule).data ?? []).filter(isCounted);
  const written = rules.hits.length + rules.boosts.length + rules.counters.length;
  return { hits, boosts, counters, dropped: written - hits.length - boosts.length - counters.length };
}
