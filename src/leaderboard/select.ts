import type { Hero } from '@/catalog/schema';
import type { LeaderboardEntry } from './api';

const SHOWN = 5;

export interface TopPlayer {
  place: number;
  name: string;
  heroes: readonly Hero[];
}

export function selectTopPlayers({
  entries,
  heroes,
}: {
  entries: readonly LeaderboardEntry[];
  heroes: readonly Hero[];
}): TopPlayer[] {
  const heroById = new Map(heroes.map((hero) => [hero.id, hero]));
  return entries
    .flatMap(({ account_name, rank, top_hero_ids }) => {
      const name = account_name?.trim();
      if (!name || !rank) return [];
      return [{ place: rank, name, heroes: top_hero_ids.flatMap((id) => heroById.get(id) ?? []) }];
    })
    .toSorted((a, b) => a.place - b.place)
    .slice(0, SHOWN);
}
