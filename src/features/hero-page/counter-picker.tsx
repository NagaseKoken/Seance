'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import type { CounterItem } from '@/counters';
import { formatNumber } from '@/components/format';
import { ItemIcon } from '@/features/items/item-icon';
import { CounterPortrait, type PortraitArt, type Tear } from './counter-portrait';

const TEAR_LEVEL = { shallow: 56, deep: 45 };
const TEAR_SLOPES = [-16, 14, -8, 18, -20, 9] as const;

const formatWins = (extraWins: number) => `+${extraWins.toFixed(1)}`;

function tearFor({ strength, order }: { strength: number; order: number }): Tear {
  return {
    level: TEAR_LEVEL.shallow + (TEAR_LEVEL.deep - TEAR_LEVEL.shallow) * strength,
    slope: TEAR_SLOPES[order % TEAR_SLOPES.length] ?? 0,
  };
}

function CounterTile({
  counter: { item, extraWins },
  isChosen,
  onChoose,
}: {
  counter: CounterItem;
  isChosen: boolean;
  onChoose: (() => void) | undefined;
}) {
  const content = (
    <>
      <ItemIcon
        item={item}
        sizes="(min-width: 1024px) 24vw, 31vw"
        className={`w-full self-end transition-[translate,filter,box-shadow] duration-700 ease-settle ${isChosen ? '-translate-y-2.5 shadow-[0_24px_50px_rgb(5_7_12/0.7)]' : 'shadow-[0_10px_24px_rgb(5_7_12/0.4)] brightness-75 group-hover:brightness-100'}`}
      />
      <span className="block self-start pt-3">
        <strong className="block text-[17px] sm:text-[21px]">{item.name}</strong>
        <span className="mt-1 block text-[17px] sm:text-[19px]">{formatWins(extraWins)} wins</span>
        <span className="mt-0.5 block text-[17px] sm:text-[19px]">{formatNumber(item.price)} souls</span>
      </span>
    </>
  );
  const look = `group row-span-2 mb-7 grid grid-rows-subgrid rounded-sm text-left leading-[1.1] transition-colors duration-300 ${isChosen ? 'text-amber' : 'hover:text-amber'}`;

  return onChoose ? (
    <button type="button" aria-pressed={isChosen} onClick={onChoose} className={look}>
      {content}
    </button>
  ) : (
    <div className={look}>{content}</div>
  );
}

export function CounterPicker({
  heroName,
  art,
  best,
  others,
  children,
}: {
  heroName: string;
  art: PortraitArt;
  best: CounterItem;
  others: readonly CounterItem[];
  children: ReactNode;
}) {
  const [chosenSlug, setChosenSlug] = useState(best.item.slug);
  const counters = [best, ...others];
  const order = Math.max(0, counters.findIndex(({ item }) => item.slug === chosenSlug));
  const { item, extraWins } = counters[order] ?? best;

  return (
    <>
      <div className="sm:w-[46%] lg:w-[44%]">
        {children}
        <CounterPortrait art={art} tear={tearFor({ strength: extraWins / best.extraWins, order })} />
        <div aria-live="polite" className="relative sm:mt-[clamp(30px,3vw,46px)]">
          <div key={item.slug} className="origin-left animate-fall">
            <p className="-ml-[0.07em] text-[clamp(110px,17vw,250px)] leading-[0.76] font-bold tracking-[-0.04em] text-amber">
              {formatWins(extraWins)}
            </p>
            <p className="mt-[clamp(18px,1.8vw,28px)] text-[clamp(25px,2.4vw,34px)] leading-[1.05] font-bold text-balance">
              more wins in every 100 games with {item.name}
            </p>
            <p className="mt-2.5 max-w-[26em] text-pretty">{item.description}</p>
          </div>
        </div>
        <Link
          href={`/items/${item.slug}`}
          className="relative mt-1.5 inline-flex min-h-11 items-center font-semibold underline underline-offset-[5px] transition-colors hover:text-amber"
        >
          More about {item.name}
        </Link>
      </div>
      <div
        role="group"
        aria-label={`Items that win more often against ${heroName}`}
        className="relative mt-9 grid grid-cols-3 gap-x-3 gap-y-0 lg:mt-12 lg:grid-cols-[21fr_16fr_14fr_12fr_12fr_12fr] lg:gap-x-[clamp(14px,1.8vw,28px)]"
      >
        {counters.map((counter) => (
          <CounterTile
            key={counter.item.slug}
            counter={counter}
            isChosen={counter.item.slug === item.slug}
            onChoose={others.length > 0 ? () => setChosenSlug(counter.item.slug) : undefined}
          />
        ))}
      </div>
    </>
  );
}
