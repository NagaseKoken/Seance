import { useState } from 'react';
import { KINDS, type Item } from '@/catalog/schema';
import { formatNumber } from '@/components/format';
import { delayBy } from '@/components/css-variables';
import { pricesOf, type Filters } from './filters';
import { ItemIcon } from './item-icon';
import { ItemLink } from './item-link';
import { KIND_COLOR, KIND_LABEL } from './kinds';

const FIRST_DELAY = 0.2;
const STEP = 0.022;
const LAST_STEP = 40;

const SHELF = {
  search: { kinds: 'flex-row flex-wrap gap-x-[34px] gap-y-5', shelf: 'flex flex-wrap', cell: 'w-[95px] max-sm:w-[calc((100vw-64px)/3)]' },
  narrow: { kinds: 'flex-col gap-5', shelf: 'grid grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(96px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(90px,1fr))]', cell: '' },
  wide: { kinds: 'flex-col gap-5', shelf: 'grid grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(96px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(130px,1fr))]', cell: '' },
} as const;

export function Shop({
  items,
  leaving,
  filters,
  selected,
}: {
  items: readonly Item[];
  leaving: ReadonlySet<string>;
  filters: Filters;
  selected: string | null;
}) {
  const [firstFilters] = useState(filters);
  const isFirstShow = firstFilters === filters;
  const layout = SHELF[filters.query.trim() ? 'search' : selected === null ? 'wide' : 'narrow'];
  const order = new Map(items.map((item, index) => [item.slug, index]));
  const delayFor = (item: Item) =>
    isFirstShow ? FIRST_DELAY + Math.min(order.get(item.slug) ?? 0, LAST_STEP) * STEP : 0;

  return (
    <div className="flex flex-col gap-[52px]">
      {pricesOf(items).map((price) => {
        const affordable = items.filter((item) => item.price === price);
        return (
          <section key={price} aria-label={`${formatNumber(price)} souls`}>
            <h2 className="mb-3 text-[44px] leading-none font-bold tracking-[-0.01em]">
              {formatNumber(price)} <span className="text-[25px] font-semibold tracking-normal text-muted">souls</span>
            </h2>
            <div className={`flex ${layout.kinds}`}>
              {KINDS.map((kind) => {
                const shelf = affordable.filter((item) => item.kind === kind);
                if (shelf.length === 0) return null;
                return (
                  <div key={kind}>
                    <h3 className={`mb-2.5 leading-none font-semibold ${KIND_COLOR[kind]}`}>{KIND_LABEL[kind]}</h3>
                    <ul className={`gap-x-3.5 gap-y-5 sm:gap-y-[18px] ${layout.shelf}`}>
                      {shelf.map((item) => (
                        <li key={item.slug} data-slide={item.slug} className={`min-w-0 ${layout.cell}`}>
                          <ItemLink
                            slug={item.slug}
                            aria-current={item.slug === selected ? 'page' : undefined}
                            style={delayBy(delayFor(item))}
                            className={`group flex animate-wave flex-col gap-[7px] text-[17.5px] leading-[1.05] font-semibold transition-[opacity,scale,color] duration-[170ms] hover:text-amber aria-[current=page]:text-amber ${leaving.has(item.slug) ? 'scale-[0.72] opacity-0' : ''}`}
                          >
                            <ItemIcon
                              item={item}
                              sizes="(min-width: 640px) 150px, 30vw"
                              className="w-full shadow-[0_8px_18px_rgb(5_7_12/0.45)] transition duration-[450ms] ease-settle group-hover:-translate-y-[5px] group-hover:scale-[1.07] group-active:scale-95 group-aria-[current=page]:shadow-[0_0_0_3px_var(--color-ink),0_0_0_6px_var(--color-amber),0_12px_24px_rgb(5_7_12/0.6)]"
                            />
                            <span className="-mr-[3px]">{item.name}</span>
                          </ItemLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
