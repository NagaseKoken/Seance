'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Hero } from '@/catalog/schema';
import { formatPercent } from '@/components/format';
import { Portrait } from '@/features/heroes/portrait';
import type { Matchup } from '@/stats/summarize';
import { MATCHUP_PORTRAIT_SIZES, MatchupCard } from './matchup-card';
import { isTurnedAway } from './matchup-facing';
import { describeMatchup } from './matchup-verdict';

function Fighter({ hero, facing, ahead }: { hero: Hero; facing: 'left' | 'right'; ahead: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`w-[min(100%,250px)] origin-bottom sm:w-[min(100%,clamp(200px,37svh,430px))] justify-self-center transition-[scale,filter] duration-900 ease-settle ${ahead ? 'scale-106' : 'scale-88 brightness-60 saturate-75'}`}
    >
      <div key={hero.slug} className={facing === 'left' ? 'origin-bottom animate-challenge' : ''}>
        <Portrait
          hero={hero}
          sizes={MATCHUP_PORTRAIT_SIZES}
          className={`block w-full [clip-path:inset(1px)] mask-x-from-83% mask-x-to-98% mask-b-from-76% mask-b-to-98% ${isTurnedAway(hero.slug, facing) ? '-scale-x-100' : ''}`}
        />
      </div>
    </div>
  );
}

function Rivals({
  title,
  matchups,
  chosen,
  onChoose,
}: {
  title: string;
  matchups: readonly Matchup[];
  chosen: Matchup;
  onChoose: (slug: string) => void;
}) {
  if (matchups.length === 0) return null;
  return (
    <div role="group" aria-label={title}>
      <h3 className="mb-[clamp(20px,2.1vw,30px)] text-[clamp(28px,2.6vw,38px)] leading-none font-bold">{title}</h3>
      <div className="grid grid-cols-4">
        {matchups.map((matchup) => (
          <MatchupCard
            key={matchup.hero.slug}
            matchup={matchup}
            chosen={matchup.hero.slug === chosen.hero.slug}
            onChoose={() => onChoose(matchup.hero.slug)}
          />
        ))}
      </div>
    </div>
  );
}

export function MatchupDuel({
  hero,
  first,
  betterAgainst,
  worseAgainst,
}: {
  hero: Hero;
  first: Matchup;
  betterAgainst: readonly Matchup[];
  worseAgainst: readonly Matchup[];
}) {
  const [slug, setSlug] = useState(first.hero.slug);
  const chosen = [...betterAgainst, ...worseAgainst].find((matchup) => matchup.hero.slug === slug) ?? first;
  const opponent = chosen.hero;
  const winning = chosen.winRate >= 50;

  return (
    <>
      <div className="mt-5 grid grid-cols-2 items-end sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
        <Fighter hero={hero} facing="right" ahead={winning} />
        <div className="relative z-1 col-span-2 row-start-2 self-center text-center text-shadow-[0_3px_26px_rgb(5_7_12/0.85)] sm:col-span-1 sm:row-start-auto">
          <div aria-live="polite" aria-atomic="true">
            <p
              key={opponent.slug}
              className="animate-clash text-[clamp(92px,12.4vw,184px)] leading-[0.8] font-bold tracking-[-0.03em] text-amber"
            >
              {formatPercent(chosen.winRate)}
            </p>
            <p className="mt-5 text-[clamp(25px,2.4vw,34px)] leading-[1.05] font-bold text-balance">win rate against {opponent.name}</p>
            <p className="mx-auto mt-2.5 max-w-[24em] text-balance">{describeMatchup(chosen)}</p>
          </div>
          <Link
            href={`/heroes/${opponent.slug}`}
            className="relative z-1 mt-1.5 inline-flex min-h-11 items-center font-semibold underline underline-offset-[5px] transition-colors hover:text-amber"
          >
            Open {opponent.name}’s page
          </Link>
        </div>
        <Fighter hero={opponent} facing="left" ahead={!winning} />
      </div>
      <div className="mt-[clamp(24px,2.2vw,34px)] grid gap-x-[clamp(24px,4vw,60px)] gap-y-9 lg:grid-cols-2">
        <Rivals title="Better against" matchups={betterAgainst} chosen={chosen} onChoose={setSlug} />
        <Rivals title="Worse against" matchups={worseAgainst} chosen={chosen} onChoose={setSlug} />
      </div>
    </>
  );
}
