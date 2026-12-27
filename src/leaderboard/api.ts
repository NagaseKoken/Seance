import { z } from 'zod';
import type { Region } from './regions';

const leaderboard = z.object({
  entries: z.array(
    z.object({
      account_name: z.string().nullish(),
      rank: z.number().nullish(),
      top_hero_ids: z.array(z.number()),
    }),
  ),
});

export type LeaderboardEntry = z.infer<typeof leaderboard>['entries'][number];

export const parseLeaderboard = (response: unknown): LeaderboardEntry[] => leaderboard.parse(response).entries;

export async function fetchLeaderboard(region: Region): Promise<LeaderboardEntry[]> {
  const response = await fetch(`https://api.deadlock-api.com/v1/leaderboard/${region}`, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Deadlock API leaderboard/${region} answered ${response.status}`);
  return parseLeaderboard(await response.json());
}
