export const TIERS = ['S', 'A', 'B', 'C'] as const;
export type Tier = (typeof TIERS)[number];

const LOWEST_WIN_RATE = { S: 54, A: 51, B: 48, C: 0 } as const satisfies Record<Tier, number>;

export const tierFor = (winRate: number): Tier => TIERS.find((tier) => winRate >= LOWEST_WIN_RATE[tier]) ?? 'C';
