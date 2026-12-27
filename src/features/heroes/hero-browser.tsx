'use client';

import { useRouter } from 'next/navigation';
import { useRef, type KeyboardEvent } from 'react';
import { InlineScript } from '@/components/inline-script';
import { Segmented } from '@/components/segmented';
import type { HeroStanding } from '@/stats/summarize';
import { groupByTier, nextSort, searchHeroes, sortHeroes } from './browse';
import { HeroTable } from './hero-table';
import { HIDE_LIST_UNTIL_ADDRESS_IS_READ } from './list-settings';
import { TierList } from './tier-list';
import { useListSettings } from './use-list-settings';

const VIEWS = [
  { value: 'tiers', label: 'Tier list', className: 'px-[18px]' },
  { value: 'table', label: 'Table', className: 'px-[18px]' },
] as const;

export function HeroBrowser({ standings, days }: { standings: readonly HeroStanding[]; days: number }) {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const { settings, addressRead, change } = useListSettings();
  const { query, view, sort } = settings;

  const found = searchHeroes(standings, query);
  const [first, ...others] = found;

  const onFieldKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && query !== '') {
      event.preventDefault();
      change({ query: '' });
    }
    if (event.key === 'Enter' && query.trim() !== '' && first && others.length === 0) {
      router.push(`/heroes/${first.hero.slug}`);
    }
  };

  return (
    <main suppressHydrationWarning className="px-gutter pt-[clamp(10px,2vw,26px)] pb-[clamp(56px,7vw,100px)]">
      <InlineScript html={HIDE_LIST_UNTIL_ADDRESS_IS_READ} />
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 -z-10 h-[clamp(560px,62vw,940px)] bg-ink transition-opacity duration-700 ${view === 'table' ? 'opacity-55' : 'opacity-0'}`}
      />
      <div className="relative z-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <h1 className="overflow-hidden pr-1 pb-1 text-[clamp(56px,6vw,84px)] leading-[0.92] font-bold tracking-[-0.025em] text-shadow-[0_4px_30px_rgb(5_7_12/0.6)]">
            <span className="block animate-rise">Heroes</span>
          </h1>
          <p className="mt-2 animate-fall text-balance text-shadow-[0_1px_10px_rgb(5_7_12/0.9)]">
            Tiers come from win rate over the last {days} days. S is strongest, C is weakest.
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2.5 sm:w-auto">
          <div role="search" className="flex h-[54px] w-[270px] flex-[1_1_240px] items-center rounded-md bg-cream text-ink outline-offset-3 outline-amber has-[input:focus-visible]:outline-3">
            <input
              ref={field}
              type="text"
              aria-label="Find a hero"
              placeholder="Find a hero"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => change({ query: event.target.value })}
              onKeyDown={onFieldKey}
              className="h-full min-w-0 flex-1 rounded-md pl-[18px] font-semibold focus-visible:outline-none placeholder:text-ink/75"
            />
            {query !== '' && (
              <button
                type="button"
                onClick={() => {
                  change({ query: '' });
                  field.current?.focus();
                }}
                className="mx-[5px] h-11 flex-none rounded-sm bg-amber px-4 font-bold text-coal transition-colors hover:bg-amber-light"
              >
                Clear
              </button>
            )}
          </div>
          <Segmented
            label="Show heroes as"
            segments={VIEWS}
            value={view}
            onChange={(chosen) => change({ view: chosen })}
            className="flex-[1_0_auto] rounded-md bg-ink/88 p-[5px]"
          />
        </div>
      </div>
      <p role="status" className="sr-only">
        {query.trim() !== '' && `${found.length} ${found.length === 1 ? 'hero' : 'heroes'} found`}
      </p>
      <div className={addressRead ? undefined : 'in-data-waiting:min-h-dvh in-data-waiting:*:hidden'}>
        {found.length === 0 ? (
          <p className="my-[clamp(60px,9vw,130px)] animate-fall text-[clamp(30px,3.6vw,52px)] leading-none font-bold">
            No hero with that name
          </p>
        ) : view === 'tiers' ? (
          <TierList groups={groupByTier(found)} />
        ) : (
          <HeroTable
            standings={sortHeroes(found, sort)}
            sort={sort}
            onSort={(column) => change({ sort: nextSort(sort, column) })}
          />
        )}
      </div>
    </main>
  );
}
