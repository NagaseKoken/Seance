const LOWEST_NET_SHARE = -1;

const combine = (percents: readonly number[]): number => 1 - percents.reduce((left, percent) => left * (1 - percent / 100), 1);

export const netShare = (percents: readonly number[]): number =>
  combine(percents.filter((percent) => percent > 0)) - combine(percents.filter((percent) => percent < 0).map(Math.abs));

export const shareKept = (resists: readonly number[]): number => 1 - Math.max(LOWEST_NET_SHARE, netShare(resists));
