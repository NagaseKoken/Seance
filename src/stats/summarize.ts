import type { Hero, Item } from '@/catalog/schema';
import type { HeroRow, ItemRow, MatchupRow } from './api';
import { tierFor, type Tier } from './tiers';
import { FEWEST_GAMES_TO_JUDGE } from './window';

const PLAYERS_PER_MATCH = 12;
const MATCHUPS_SHOWN = 4;

export interface Matchup {
  hero: Hero;
  winRate: number;
  edge: number;
}

export interface HeroStanding {
  hero: Hero;
  tier: Tier;
  winRate: number;
  pickRate: number;
  betterAgainst: Matchup[];
  worseAgainst: Matchup[];
}

export interface ItemRate {
  winRate: number;
  buyRate: number;
}

const percent = (part: number, whole: number) => (100 * part) / whole;
const average = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const totalPlayers = (rows: readonly HeroRow[]) => rows.reduce((sum, row) => sum + row.matches, 0);

function averageBy<T>(rows: readonly T[], keyOf: (row: T) => number, valueOf: (row: T) => number) {
  const averages = new Map([...Map.groupBy(rows, keyOf)].map(([key, group]) => [key, average(group.map(valueOf))]));
  const overall = average([...averages.values()]);
  return (key: number) => averages.get(key) ?? overall;
}

function matchupEdges(rows: readonly MatchupRow[]) {
  const winRateOf = (row: MatchupRow) => percent(row.wins, row.matches_played);
  const usualFor = averageBy(rows, (row) => row.hero_id, winRateOf);
  const usualAgainst = averageBy(rows, (row) => row.enemy_hero_id, winRateOf);
  const overall = average(rows.map(winRateOf));
  return rows.map((row) => ({
    heroId: row.hero_id,
    enemyId: row.enemy_hero_id,
    winRate: winRateOf(row),
    edge: winRateOf(row) - (usualFor(row.hero_id) + usualAgainst(row.enemy_hero_id) - overall),
  }));
}

export function summarizeHeroes({
  heroes,
  heroRows,
  matchupRows,
}: {
  heroes: readonly Hero[];
  heroRows: readonly HeroRow[];
  matchupRows: readonly MatchupRow[];
}): HeroStanding[] {
  const heroesById = new Map(heroes.map((hero) => [hero.id, hero]));
  const matches = totalPlayers(heroRows) / PLAYERS_PER_MATCH;
  const edgesByHero = Map.groupBy(matchupEdges(matchupRows), (matchup) => matchup.heroId);

  return heroRows
    .flatMap((row) => {
      const hero = heroesById.get(row.hero_id);
      if (!hero || row.matches < FEWEST_GAMES_TO_JUDGE) return [];
      const winRate = percent(row.wins, row.matches);
      const matchups = (edgesByHero.get(row.hero_id) ?? [])
        .flatMap(({ enemyId, winRate: against, edge }) => {
          const enemy = heroesById.get(enemyId);
          return enemy ? [{ hero: enemy, winRate: against, edge }] : [];
        })
        .sort((a, b) => b.edge - a.edge);
      return [
        {
          hero,
          tier: tierFor(winRate),
          winRate,
          pickRate: percent(row.matches, matches),
          betterAgainst: matchups.filter(({ edge }) => edge > 0).slice(0, MATCHUPS_SHOWN),
          worseAgainst: matchups
            .filter(({ edge }) => edge < 0)
            .slice(-MATCHUPS_SHOWN)
            .reverse(),
        },
      ];
    })
    .sort((a, b) => b.winRate - a.winRate);
}

export function summarizeItems({
  items,
  itemRows,
  heroRows,
}: {
  items: readonly Item[];
  itemRows: readonly ItemRow[];
  heroRows: readonly HeroRow[];
}): Record<string, ItemRate> {
  const rowsById = new Map(itemRows.map((row) => [row.item_id, row]));
  const players = totalPlayers(heroRows);

  return Object.fromEntries(
    items.flatMap((item) => {
      const row = rowsById.get(item.id);
      return row && row.matches > 0
        ? [[item.slug, { winRate: percent(row.wins, row.matches), buyRate: percent(row.matches, players) }]]
        : [];
    }),
  );
}
