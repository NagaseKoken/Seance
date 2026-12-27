import { z } from 'zod';
import { filledList, request } from '@/stats/api';
import type { Window } from '@/stats/window';

const itemGames = filledList(
  z.object({ item_id: z.number(), bucket: z.number(), wins: z.number(), matches: z.number().positive() }),
);

export type ItemGames = z.infer<typeof itemGames>[number];

const fetchItemGames = (bucket: 'hero' | 'enemy_hero', window: Window) =>
  request({ path: 'item-stats', schema: itemGames, window, params: { bucket } });

export const fetchGamesByBuyer = (window: Window) => fetchItemGames('hero', window);
export const fetchGamesByEnemy = (window: Window) => fetchItemGames('enemy_hero', window);
