'use client';

import { useState } from 'react';
import type { Ability } from '@/abilities';

function Numbers({ stats }: { stats: Ability['stats'] }) {
  return (
    <dl className="flex flex-wrap gap-x-[clamp(20px,2.5vw,36px)] gap-y-3">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex max-w-[6em] flex-col-reverse justify-end">
          <dt className="mt-1 text-[19px] leading-[1.1]">{label}</dt>
          <dd className="text-[clamp(34px,3.2vw,46px)] leading-[0.95] font-bold tracking-[-0.015em] whitespace-nowrap text-amber">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Upgrades({ upgrades }: { upgrades: readonly string[] }) {
  return (
    <ol className="space-y-1.5">
      {upgrades.map((upgrade, index) => (
        <li key={upgrade} className="flex items-baseline gap-3 leading-[1.15]">
          <span className="w-[0.6em] flex-none text-[30px] leading-none font-bold text-amber">{index + 1}</span>
          {upgrade}
        </li>
      ))}
    </ol>
  );
}

export function AbilityDetails({ ability }: { ability: Ability }) {
  const [showsUpgrades, setShowsUpgrades] = useState(false);
  const { id, name, description, stats, upgrades } = ability;

  return (
    <div className="mt-4 max-w-[620px] animate-fall [--delay:0.5s] md:mt-5 md:w-[48vw]">
      <div aria-live="polite">
        <div key={id} className="animate-fall [--delay:0s]">
          <h3 className="text-[32px] leading-none font-bold text-amber md:sr-only">{name}</h3>
          {description && (
            <p className="mt-2 text-[21px] leading-[1.18] font-semibold text-pretty md:mt-0 md:text-[clamp(21px,1.7vw,25px)]">
              {description}
            </p>
          )}
        </div>
        <div key={`${id} ${showsUpgrades}`} className="mt-4 animate-fall [--delay:0s]">
          {showsUpgrades ? <Upgrades upgrades={upgrades} /> : <Numbers stats={stats} />}
        </div>
      </div>
      {upgrades.length > 0 && (
        <button
          type="button"
          onClick={() => setShowsUpgrades(!showsUpgrades)}
          className="mt-4 h-11 rounded-sm bg-cream/12 px-4 font-semibold transition-colors hover:bg-amber hover:text-coal"
        >
          {showsUpgrades ? 'See numbers' : 'See upgrades'}
        </button>
      )}
    </div>
  );
}
