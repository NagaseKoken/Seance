import type { Hero } from '@/catalog/schema';
import { formatPercent } from '@/components/format';
import type { HeroStanding } from '@/stats/summarize';

export function SceneFacts({ hero, standing, days }: { hero: Hero; standing: HeroStanding | undefined; days: number }) {
  if (!standing) {
    return (
      <p className="mt-6 max-w-[22em] animate-fall text-[24px] leading-[1.15] font-semibold [--delay:0.2s]">
        Too few matches with {hero.name} in the last {days} days, so there is no tier or win rate yet.
      </p>
    );
  }
  const facts = [
    { label: 'Tier', value: standing.tier },
    { label: 'Win rate', value: formatPercent(standing.winRate) },
    { label: 'How often picked', value: formatPercent(standing.pickRate) },
  ];
  return (
    <div className="mt-[clamp(18px,3.4svh,34px)] animate-fall [--delay:0.2s]">
      <dl className="flex gap-x-[clamp(24px,3.4vw,50px)]">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="mt-1.5 text-[19px] leading-[1.1] md:text-[21px]">{label}</dt>
            <dd className="text-[clamp(42px,4.4vw,64px)] leading-[0.9] font-bold tracking-[-0.02em]">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 max-w-[28em] text-[19px] md:w-[46vw] leading-[1.2] text-pretty text-muted">
        From all matches of the last {days} days. S is the strongest tier, C the weakest.
      </p>
    </div>
  );
}
