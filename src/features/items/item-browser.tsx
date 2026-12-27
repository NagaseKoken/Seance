'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import type { Item } from '@/catalog/schema';
import { Segmented } from '@/components/segmented';
import { scaleFor } from './bars';
import { FilterBar } from './filter-bar';
import { filterItems, NO_FILTERS, pricesOf } from './filters';
import { RatesTable } from './rates-table';
import { Shop } from './shop';
import { SlidingList } from './sliding-list';
import { sortingBy, type ItemRates } from './sorting';

const FADE_OUT_MS = 170;

const VIEWS = [
  { value: 'shop', label: 'Shop', className: 'px-4' },
  { value: 'rates', label: 'Win rates', className: 'px-4' },
] as const;

type View = (typeof VIEWS)[number]['value'];

function useSelectedItem() {
  const slug = useSelectedLayoutSegment();
  const [selection, setSelection] = useState({ slug, replacedAnother: false });
  if (selection.slug !== slug) setSelection({ slug, replacedAnother: selection.slug !== null });
  return selection;
}

export function ItemBrowser({
  items,
  rates,
  days,
  children,
}: {
  items: readonly Item[];
  rates: ItemRates;
  days: number;
  children: ReactNode;
}) {
  const { slug: selected, replacedAnother } = useSelectedItem();
  const [view, setView] = useState<View>('shop');
  const [sorting, setSorting] = useState(sortingBy('winRate'));
  const [filters, setFilters] = useState(NO_FILTERS);
  const [shownFilters, setShownFilters] = useState(filters);

  const wanted = filterItems({ items, filters });
  const shown = filterItems({ items, filters: shownFilters });
  const staying = new Set(wanted.map((item) => item.slug));
  const leaving = new Set(shown.map((item) => item.slug).filter((slug) => !staying.has(slug)));
  const fadeOut = leaving.size > 0 ? FADE_OUT_MS : 0;

  useEffect(() => {
    const timer = setTimeout(() => setShownFilters(filters), fadeOut);
    return () => clearTimeout(timer);
  }, [filters, fadeOut]);

  return (
    <main
      className={`relative z-[31] px-gutter pt-[clamp(10px,2vw,26px)] pb-[90px] ${selected === null ? '' : 'lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-x-11'}`}
    >
      <div className="min-w-0">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-x-6 gap-y-2.5">
          <div className="flex items-baseline gap-[18px] text-shadow-[0_3px_24px_rgb(5_7_12/0.7)]">
            <h1 className="overflow-hidden pr-1 pb-2 text-[clamp(62px,6vw,84px)] leading-[0.92] font-bold tracking-[-0.02em]">
              <span className="block animate-rise">Items</span>
            </h1>
            <span role="status" className="text-[23px] font-semibold">
              {wanted.length} {wanted.length === 1 ? 'item' : 'items'}
            </span>
          </div>
          <Segmented label="View" segments={VIEWS} value={view} onChange={setView} className="gap-1 rounded-md bg-ink/86 p-[5px]" />
        </div>
        <FilterBar prices={pricesOf(items)} filters={filters} onChange={setFilters} />
        <SlidingList key={view} backToTopOn={shownFilters} className="scroll-mt-24 sm:[&_a]:scroll-mt-44">
          {shown.length === 0 ? (
            <div className="min-h-[40vh] animate-fall py-10">
              <p className="mb-[18px] text-[34px] font-bold">No items found</p>
              <button
                type="button"
                onClick={() => setFilters(NO_FILTERS)}
                className="h-[52px] rounded-sm bg-amber px-[22px] font-bold text-coal transition-colors hover:bg-amber-light"
              >
                Show all items
              </button>
            </div>
          ) : view === 'shop' ? (
            <Shop items={shown} leaving={leaving} filters={shownFilters} selected={selected} />
          ) : (
            <RatesTable
              items={shown}
              leaving={leaving}
              rates={rates}
              scale={scaleFor(rates)}
              days={days}
              sorting={sorting}
              onSort={setSorting}
              selected={selected}
            />
          )}
        </SlidingList>
      </div>
      <div className={replacedAnother ? '*:animate-none!' : undefined}>{children}</div>
    </main>
  );
}
