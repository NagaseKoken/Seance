import type { CSSProperties } from 'react';
import type { Item } from '@/catalog/schema';
import { formatNumber, formatPercent } from '@/components/format';
import type { ItemRate } from '@/stats/summarize';
import { buyRateWidth, winRateBar, type RateScale } from './bars';
import { delayBy } from '@/components/css-variables';
import { ItemIcon } from './item-icon';
import { ItemLink } from './item-link';
import { KIND_COLOR, KIND_LABEL } from './kinds';
import { nextSorting, sortItems, type ItemRates, type SortColumn, type Sorting } from './sorting';

const STEP = 0.03;
const LAST_STEP = 14;

const GRID =
  'grid items-center gap-x-2.5 grid-cols-[50px_minmax(0,1fr)_84px_66px] sm:gap-x-4 sm:grid-cols-[52px_minmax(0,1.5fr)_74px_minmax(0,1.5fr)_minmax(0,1.1fr)]';

const COLUMNS = [
  { column: 'name', label: 'Name', short: 'Name', ascending: 'A to Z', descending: 'Z to A', className: 'sm:col-span-2' },
  { column: 'price', label: 'Price', short: 'Price', ascending: 'lowest first', descending: 'highest first', className: '' },
  { column: 'winRate', label: 'Win rate', short: 'Win rate', ascending: 'lowest first', descending: 'highest first', className: '' },
  { column: 'buyRate', label: 'How often bought', short: 'Bought', ascending: 'lowest first', descending: 'highest first', className: '' },
] as const satisfies readonly (Record<Sorting['direction'] | 'label' | 'short' | 'className', string> & { column: SortColumn })[];

const describe = ({ item, rate }: { item: Item; rate: ItemRate | undefined }) =>
  [
    item.name,
    KIND_LABEL[item.kind],
    `${formatNumber(item.price)} souls`,
    rate
      ? `win rate ${formatPercent(rate.winRate)}, bought by ${formatPercent(rate.buyRate)} of players`
      : 'no matches in this period',
  ].join(', ');

function Bar({ className, style }: { className: string; style: CSSProperties }) {
  return (
    <span className="relative h-[9px] flex-[1_1_60px] rounded-[2px] bg-cream/9">
      <span className={`absolute inset-y-0 animate-grow rounded-[2px] ${className}`} style={style} />
    </span>
  );
}

function Rates({ rate, scale }: { rate: ItemRate | undefined; scale: RateScale }) {
  if (!rate) return <span className="col-span-2 text-muted">No matches</span>;
  const win = winRateBar({ winRate: rate.winRate, scale });
  return (
    <>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-[5px]">
        <span className="w-[66px] text-[24px] leading-none font-bold">{formatPercent(rate.winRate)}</span>
        <Bar
          className={win.side === 'above' ? 'origin-left bg-amber' : 'origin-right bg-ice'}
          style={{ left: `${win.left}%`, width: `${win.width}%` }}
        />
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-[5px]">
        <span className="w-[62px] leading-none">{formatPercent(rate.buyRate)}</span>
        <Bar className="left-0 origin-left bg-muted" style={{ width: `${buyRateWidth({ buyRate: rate.buyRate, scale })}%` }} />
      </span>
    </>
  );
}

export function RatesTable({
  items,
  leaving,
  rates,
  scale,
  days,
  sorting,
  onSort,
  selected,
}: {
  items: readonly Item[];
  leaving: ReadonlySet<string>;
  rates: ItemRates;
  scale: RateScale;
  days: number;
  sorting: Sorting;
  onSort: (sorting: Sorting) => void;
  selected: string | null;
}) {
  return (
    <div className="animate-fall">
      <p className="mb-1 text-pretty text-muted">
        Last {days} days, for players who bought the item. Expensive items rank high partly because players who are ahead can
        afford them. Bars start at 50%.
      </p>
      <div role="group" aria-label="Sort by" className={`sm:pr-3 sm:pl-[7px] ${GRID}`}>
        {COLUMNS.map(({ column, label, short, className, ...directions }) => {
          const active = sorting.column === column;
          return (
            <button
              key={column}
              type="button"
              aria-pressed={active}
              aria-label={active ? `${label}, ${directions[sorting.direction]}` : label}
              onClick={() => onSort(nextSorting({ current: sorting, column }))}
              className={`min-h-11 text-left font-semibold whitespace-nowrap text-muted transition-colors hover:text-amber aria-pressed:text-amber ${className}`}
            >
              <span className="max-sm:hidden">{label}</span>
              <span className="sm:hidden">{short}</span>
              <svg
                aria-hidden="true"
                width="11"
                height="9"
                viewBox="0 0 11 9"
                className={`ml-1 inline-block align-baseline transition-transform duration-300 sm:ml-[7px] ${active ? '' : 'opacity-0'} ${sorting.direction === 'ascending' ? 'rotate-180' : ''}`}
              >
                <path d="M0 0h11L5.5 9z" fill="currentColor" />
              </svg>
            </button>
          );
        })}
      </div>
      <ul>
        {sortItems({ items, rates, sorting }).map((item, index) => {
          const rate = rates[item.slug];
          return (
            <li key={item.slug} data-slide={item.slug}>
              <ItemLink
                slug={item.slug}
                aria-label={describe({ item, rate })}
                aria-current={item.slug === selected ? 'page' : undefined}
                style={delayBy(Math.min(index, LAST_STEP) * STEP)}
                className={`group min-h-[66px] animate-fall rounded-[5px] py-[7px] transition-[background-color,opacity] duration-[170ms] hover:bg-cream/6 aria-[current=page]:bg-amber/13 sm:pr-3 sm:pl-[7px] ${GRID} ${leaving.has(item.slug) ? 'opacity-0' : ''}`}
              >
                <ItemIcon item={item} sizes="52px" className="w-full" />
                <span className="text-[23px] leading-[1.05] font-semibold transition-colors group-aria-[current=page]:text-amber">
                  {item.name}
                  <span className="mt-1 block text-[18px] font-medium text-muted sm:hidden">
                    {formatNumber(item.price)} <span className={KIND_COLOR[item.kind]}>{KIND_LABEL[item.kind]}</span>
                  </span>
                </span>
                <span className="leading-[1.05] font-semibold max-sm:hidden">
                  {formatNumber(item.price)}
                  <span className={`mt-0.5 block text-[17px] ${KIND_COLOR[item.kind]}`}>{KIND_LABEL[item.kind]}</span>
                </span>
                <Rates rate={rate} scale={scale} />
              </ItemLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
