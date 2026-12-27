import Link from 'next/link';
import { formatPercent } from '@/components/format';
import type { HeroStanding, Matchup } from '@/stats/summarize';
import type { Sort, SortColumn } from './browse';
import { delayBy } from '@/components/css-variables';
import { Portrait } from './portrait';

const COLUMNS = [
  { column: 'name', label: 'Hero', short: 'Hero' },
  { column: 'tier', label: 'Tier', short: 'Tier' },
  { column: 'winRate', label: 'Win rate', short: 'Wins' },
  { column: 'pickRate', label: 'How often picked', short: 'Picked' },
] as const satisfies readonly { column: SortColumn; label: string; short: string }[];

const MATCHUPS_IN_TABLE = 2;
const LAST_STAGGERED_ROW = 12;
const CELL =
  'h-[62px] bg-cream/5 pr-1.5 transition-colors duration-200 group-focus-within/row:bg-cream/13 group-hover/row:bg-cream/13 sm:h-[68px] sm:pr-3.5';
const WIDE_ONLY = 'hidden min-[74rem]:table-cell';

function Matchups({ matchups }: { matchups: readonly Matchup[] }) {
  return (
    <span className="grid grid-cols-2 gap-1.5">
      {matchups.slice(0, MATCHUPS_IN_TABLE).map(({ hero }) => (
        <span key={hero.slug} className="flex items-center gap-2 leading-none">
          <span className="mt-4 block h-[52px] w-11 flex-none overflow-hidden">
            <Portrait hero={hero} sizes="64px" className="w-full" />
          </span>
          {hero.name}
        </span>
      ))}
    </span>
  );
}

export function HeroTable({
  standings,
  sort,
  onSort,
}: {
  standings: readonly HeroStanding[];
  sort: Sort;
  onSort: (column: SortColumn) => void;
}) {
  return (
    <table className="mt-[clamp(20px,2.4vw,36px)] w-full border-separate border-spacing-x-0 border-spacing-y-1 text-left">
      <caption className="sr-only">Heroes</caption>
      <thead className="font-semibold text-muted">
        <tr>
          {COLUMNS.map(({ column, label, short }) => (
            <th
              key={column}
              scope="col"
              aria-sort={sort.column === column ? sort.direction : 'none'}
              className="pr-1.5 pb-1 whitespace-nowrap first:pl-2 sm:pr-3.5 sm:first:pl-3.5"
            >
              <button
                type="button"
                onClick={() => onSort(column)}
                className={`group/sort inline-flex min-h-11 min-w-11 items-center gap-1.5 transition-colors hover:text-amber sm:gap-2 ${sort.column === column ? 'text-amber' : ''}`}
              >
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{label}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 8"
                  className={`w-3 flex-none transition-transform duration-300 ease-settle ${sort.column === column ? '' : 'opacity-0 max-sm:hidden'} ${sort.direction === 'ascending' ? 'rotate-180' : ''}`}
                >
                  <path d="M0 0h12L6 8z" fill="currentColor" />
                </svg>
              </button>
            </th>
          ))}
          <th scope="col" className={`${WIDE_ONLY} pb-1`}>
            Better against
          </th>
          <th scope="col" className={`${WIDE_ONLY} pb-1`}>
            Worse against
          </th>
        </tr>
      </thead>
      <tbody key={`${sort.column}-${sort.direction}`}>
        {standings.map(({ hero, tier, winRate, pickRate, betterAgainst, worseAgainst }, index) => (
          <tr
            key={hero.slug}
            style={delayBy(Math.min(index, LAST_STAGGERED_ROW) * 0.035)}
            className="group/row relative animate-fall"
          >
            <td className={`${CELL} rounded-l-md pl-2 sm:pl-3.5`}>
              <span className="flex h-full items-end gap-2.5 sm:gap-3">
                <span className="block h-[62px] w-[clamp(46px,5vw,64px)] flex-none origin-bottom overflow-hidden transition-transform duration-500 ease-settle group-hover/row:scale-[1.16]">
                  <Portrait hero={hero} sizes="64px" className="w-full" />
                </span>
                <Link
                  href={`/heroes/${hero.slug}`}
                  prefetch
                  className="self-center text-[clamp(19px,1.8vw,25px)] leading-none font-bold after:absolute after:inset-0 after:rounded-md focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-amber"
                >
                  {hero.name}
                </Link>
              </span>
            </td>
            <td className={`${CELL} text-[27px] font-bold`}>{tier}</td>
            <td className={`${CELL} font-semibold`}>{formatPercent(winRate)}</td>
            <td className={`${CELL} rounded-r-md font-semibold min-[74rem]:rounded-none`}>{formatPercent(pickRate)}</td>
            <td className={`${CELL} ${WIDE_ONLY}`}>
              <Matchups matchups={betterAgainst} />
            </td>
            <td className={`${CELL} ${WIDE_ONLY} rounded-r-md`}>
              <Matchups matchups={worseAgainst} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
