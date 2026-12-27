'use client';

import { useState } from 'react';
import { delayBy } from '@/components/css-variables';
import { Segmented, type Segment } from '@/components/segmented';
import { Portrait } from '@/features/heroes/portrait';
import type { TopPlayer } from '@/leaderboard';
import type { Region } from '@/leaderboard/regions';
import { SectionHeading } from './section-heading';

const SEGMENT = 'text-[18px] sm:h-9!';
const SEGMENTS: readonly Segment<Region>[] = [
  { value: 'Europe', label: 'Europe', className: SEGMENT },
  { value: 'NAmerica', label: 'North America', className: SEGMENT },
  { value: 'Asia', label: 'Asia', className: SEGMENT },
];

const HEROES_NAMED = 3;
const nameList = new Intl.ListFormat('en-GB');

function PlayerRow({ player: { place, name, heroes }, delay }: { player: TopPlayer; delay: number }) {
  const [main] = heroes;
  return (
    <li
      style={delayBy(delay)}
      className="grid min-h-[63px] animate-fall grid-cols-[32px_54px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-sm bg-cream/5 px-[18px]"
    >
      <span className="text-[28px] leading-none font-bold text-amber">{place}</span>
      <span className="h-[60px] self-end overflow-hidden">
        {main && <Portrait hero={main} sizes="54px" className="w-full mask-x-from-82% mask-x-to-100%" />}
      </span>
      <span className="py-1.5">
        <bdi className="line-clamp-2 text-left text-[23px] leading-[1.05] font-bold wrap-anywhere">{name}</bdi>
        {main && (
          <span className="block truncate text-[18px] leading-tight text-muted">
            <span className="@lg:hidden">Plays {main.name}</span>
            <span className="hidden @lg:inline">
              Plays {nameList.format(heroes.slice(0, HEROES_NAMED).map((hero) => hero.name))}
            </span>
          </span>
        )}
      </span>
    </li>
  );
}

export function TopPlayers({ players }: { players: Record<Region, readonly TopPlayer[]> }) {
  const [region, setRegion] = useState<Region>('Europe');
  const shown = players[region];
  return (
    <section aria-label="Top players" className="@container">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <SectionHeading>Top players</SectionHeading>
        <Segmented label="Region" segments={SEGMENTS} value={region} onChange={setRegion} className="mb-3.5" />
      </div>
      {shown.length === 0 ? (
        <p className="text-muted">This ranking is not available right now.</p>
      ) : (
        <ol key={region} className="flex flex-col gap-1">
          {shown.map((player, index) => (
            <PlayerRow key={index} player={player} delay={index * 0.04} />
          ))}
        </ol>
      )}
    </section>
  );
}
