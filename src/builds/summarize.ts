import type { Item } from '@/catalog/schema';
import type { AbilityOrder, HeroGames, ItemBuys } from './api';

const FEWEST_GAMES = 100;
const ITEMS_PER_PHASE = 6;
const POINTS_TO_MAX = 4;
const MIDDLE_FROM_MINUTE = 10;
const LATE_FROM_MINUTE = 20;

export interface BuildItem {
  item: Item;
  buyRate: number;
  boughtAtMinute: number;
}

export interface HeroBuild {
  games: number;
  early: readonly BuildItem[];
  middle: readonly BuildItem[];
  late: readonly BuildItem[];
  upgradeOrder: readonly number[];
}

function maxedInOrder(points: readonly number[]): number[] {
  const spent = new Map<number, number>();
  return points.filter((ability) => {
    const count = (spent.get(ability) ?? 0) + 1;
    spent.set(ability, count);
    return count === POINTS_TO_MAX;
  });
}

export function usualMaxOrder(orders: readonly AbilityOrder[]): number[] {
  const order: number[] = [];
  let following = orders.map(({ abilities, matches }) => ({ maxed: maxedInOrder(abilities), matches }));
  while (true) {
    const step = order.length;
    const games = new Map<number, number>();
    for (const { maxed, matches } of following) {
      const next = maxed[step];
      if (next !== undefined) games.set(next, (games.get(next) ?? 0) + matches);
    }
    const [favourite] = [...games].toSorted(([, a], [, b]) => b - a);
    if (!favourite) return order;
    order.push(favourite[0]);
    following = following.filter(({ maxed }) => maxed[step] === favourite[0]);
  }
}

export function soulsFor(items: readonly Item[]): number {
  const usedUp = new Set(items.flatMap(({ buildsFrom }) => buildsFrom));
  return items.filter(({ slug }) => !usedUp.has(slug)).reduce((sum, { price }) => sum + price, 0);
}

export function summarizeBuild({
  heroId,
  items,
  heroGames,
  itemBuys,
  abilityOrders,
}: {
  heroId: number;
  items: readonly Item[];
  heroGames: readonly HeroGames[];
  itemBuys: readonly ItemBuys[];
  abilityOrders: readonly AbilityOrder[];
}): HeroBuild {
  const games = heroGames.find((row) => row.hero_id === heroId)?.matches ?? 0;
  if (games < FEWEST_GAMES) return { games, early: [], middle: [], late: [], upgradeOrder: [] };
  if (abilityOrders.length === 0) throw new Error(`Deadlock API returned no ability orders for hero ${heroId}`);

  const itemsById = new Map(items.map((item) => [item.id, item]));
  const bought = itemBuys
    .flatMap((row) => {
      const item = row.bucket === heroId ? itemsById.get(row.item_id) : undefined;
      return item ? [{ item, buyRate: (100 * row.matches) / games, boughtAtMinute: row.avg_buy_time_s / 60 }] : [];
    })
    .toSorted((a, b) => b.buyRate - a.buyRate);
  const between = (from: number, to: number) =>
    bought.filter(({ boughtAtMinute }) => boughtAtMinute >= from && boughtAtMinute < to).slice(0, ITEMS_PER_PHASE);

  return {
    games,
    early: between(0, MIDDLE_FROM_MINUTE),
    middle: between(MIDDLE_FROM_MINUTE, LATE_FROM_MINUTE),
    late: between(LATE_FROM_MINUTE, Infinity),
    upgradeOrder: usualMaxOrder(abilityOrders),
  };
}
