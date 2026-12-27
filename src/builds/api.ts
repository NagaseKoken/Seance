import { z } from 'zod';
import { filledList, requestRows } from '@/stats/api';
import { mergeRows } from '@/stats/window';

const ASCENDANT = '101';

const heroGames = filledList(z.object({ hero_id: z.number(), matches: z.number() }));
const itemBuys = filledList(
  z.object({ bucket: z.number(), item_id: z.number(), matches: z.number(), avg_buy_time_s: z.number() }),
);
const abilityOrders = z.array(z.object({ abilities: z.array(z.number()), matches: z.number() }));

export type HeroGames = z.infer<typeof heroGames>[number];
export type ItemBuys = z.infer<typeof itemBuys>[number];
export type AbilityOrder = z.infer<typeof abilityOrders>[number];

const inHighRanks = { min_average_badge: ASCENDANT };

export const fetchHeroGames = () => requestRows({ path: 'hero-stats', schema: heroGames, params: inHighRanks });

function addBuys(a: ItemBuys, b: ItemBuys): ItemBuys {
  const matches = a.matches + b.matches;
  return { ...a, matches, avg_buy_time_s: (a.avg_buy_time_s * a.matches + b.avg_buy_time_s * b.matches) / matches };
}

export const fetchItemBuys = async () =>
  mergeRows(
    await requestRows({
      path: 'item-stats',
      schema: itemBuys,
      params: { ...inHighRanks, bucket: 'hero' },
      daysEach: 7,
    }),
    ({ bucket, item_id }) => `${bucket} ${item_id}`,
    addBuys,
  );

export const fetchAbilityOrders = (heroId: number) =>
  requestRows({
    path: 'ability-order-stats',
    schema: abilityOrders,
    params: { ...inHighRanks, hero_id: String(heroId), min_matches: '1' },
  });
