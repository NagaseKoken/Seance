import type { Item } from '@/catalog/schema';
import type { MatchupRow } from '@/stats/api';
import type { ItemGames } from './api';

const STANDARD_ERRORS_BEYOND_CHANCE = 4;
const FEWEST_EXTRA_WINS = 0.4;
const SHOWN = 6;

export interface CounterItem {
  item: Item;
  extraWins: number;
}

interface Tally {
  item: Item;
  heroId: number;
  wins: number;
  matches: number;
}

const sumOf = <T>(rows: readonly T[], valueOf: (row: T) => number) => rows.reduce((sum, row) => sum + valueOf(row), 0);
const averageOf = <T>(rows: readonly T[], valueOf: (row: T) => number) => sumOf(rows, valueOf) / rows.length;
const winRateOf = ({ wins, matches }: { wins: number; matches: number }) => (100 * wins) / matches;
const standardErrorOf = (tally: Tally) => Math.sqrt((winRateOf(tally) * (100 - winRateOf(tally))) / tally.matches);

function tally(rows: readonly ItemGames[], items: readonly Item[]): Tally[] {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  return [...Map.groupBy(rows, (row) => `${row.item_id} ${row.bucket}`).values()].flatMap((group) => {
    const [first] = group;
    const item = first && itemsById.get(first.item_id);
    return item
      ? [{ item, heroId: first.bucket, wins: sumOf(group, ({ wins }) => wins), matches: sumOf(group, ({ matches }) => matches) }]
      : [];
  });
}

function matchupShifts(rows: readonly MatchupRow[]) {
  const matchupRate = (row: MatchupRow) => winRateOf({ wins: row.wins, matches: row.matches_played });
  return new Map(
    [...Map.groupBy(rows, (row) => row.hero_id)].map(([heroId, matchups]) => {
      const usual = averageOf(matchups, matchupRate);
      return [heroId, new Map(matchups.map((row) => [row.enemy_hero_id, matchupRate(row) - usual]))];
    }),
  );
}

export function findCounters({
  enemyId,
  items,
  againstEnemies,
  byBuyers,
  matchups,
}: {
  enemyId: number;
  items: readonly Item[];
  againstEnemies: readonly ItemGames[];
  byBuyers: readonly ItemGames[];
  matchups: readonly MatchupRow[];
}): CounterItem[] {
  const shifts = matchupShifts(matchups);
  const buyersByItem = Map.groupBy(tally(byBuyers, items), ({ item }) => item.id);

  const surprises = tally(againstEnemies.filter(({ bucket }) => bucket === enemyId), items).flatMap((against) => {
    const buyers = (buyersByItem.get(against.item.id) ?? []).flatMap((buyer) => {
      const shift = shifts.get(buyer.heroId)?.get(enemyId);
      return buyer.heroId === enemyId || shift === undefined ? [] : [{ matches: buyer.matches, expected: winRateOf(buyer) + shift }];
    });
    const buyerMatches = sumOf(buyers, ({ matches }) => matches);
    if (buyerMatches === 0) return [];
    const expected = sumOf(buyers, (buyer) => buyer.matches * buyer.expected) / buyerMatches;
    return [{ item: against.item, matches: against.matches, surprise: winRateOf(against) - expected, chance: standardErrorOf(against) }];
  });

  return [...Map.groupBy(surprises, ({ item }) => item.price).values()]
    .flatMap((samePrice) => {
      const usual = sumOf(samePrice, ({ matches, surprise }) => matches * surprise) / sumOf(samePrice, ({ matches }) => matches);
      return samePrice.map(({ item, surprise, chance }) => ({ item, chance, extraWins: surprise - usual }));
    })
    .filter(({ extraWins, chance }) => extraWins >= FEWEST_EXTRA_WINS && extraWins > STANDARD_ERRORS_BEYOND_CHANCE * chance)
    .toSorted((a, b) => b.extraWins - a.extraWins)
    .slice(0, SHOWN)
    .map(({ item, extraWins }) => ({ item, extraWins }));
}
