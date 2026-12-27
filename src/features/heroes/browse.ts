import type { HeroStanding } from '@/stats/summarize';
import { TIERS, type Tier } from '@/stats/tiers';

export const SORT_COLUMNS = ['name', 'tier', 'winRate', 'pickRate'] as const;
export type SortColumn = (typeof SORT_COLUMNS)[number];
export type SortDirection = 'ascending' | 'descending';

export interface Sort {
  column: SortColumn;
  direction: SortDirection;
}

const FIRST_DIRECTION = {
  name: 'ascending',
  tier: 'ascending',
  winRate: 'descending',
  pickRate: 'descending',
} as const satisfies Record<SortColumn, SortDirection>;

const COMPARE: Record<SortColumn, (a: HeroStanding, b: HeroStanding) => number> = {
  name: (a, b) => a.hero.name.localeCompare(b.hero.name, 'en'),
  tier: (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier),
  winRate: (a, b) => a.winRate - b.winRate,
  pickRate: (a, b) => a.pickRate - b.pickRate,
};

const searchable = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

export function searchHeroes(standings: readonly HeroStanding[], query: string): HeroStanding[] {
  const wanted = searchable(query);
  return standings.filter(({ hero }) => searchable(hero.name).includes(wanted));
}

export function nextSort(current: Sort, column: SortColumn): Sort {
  if (current.column !== column) return { column, direction: FIRST_DIRECTION[column] };
  return { column, direction: current.direction === 'ascending' ? 'descending' : 'ascending' };
}

export function sortHeroes(standings: readonly HeroStanding[], { column, direction }: Sort): HeroStanding[] {
  const sign = direction === 'ascending' ? 1 : -1;
  return standings.toSorted((a, b) => sign * COMPARE[column](a, b) || b.winRate - a.winRate);
}

export interface TierGroup {
  tier: Tier;
  standings: HeroStanding[];
}

export function groupByTier(standings: readonly HeroStanding[]): TierGroup[] {
  return TIERS.map((tier) => ({
    tier,
    standings: standings.filter((standing) => standing.tier === tier).toSorted((a, b) => b.winRate - a.winRate),
  })).filter((group) => group.standings.length > 0);
}

export function columnsFor({ count, fewest, most }: { count: number; fewest: number; most: number }): number {
  const rows = Math.ceil(count / most);
  return Math.max(fewest, Math.ceil(count / rows));
}
