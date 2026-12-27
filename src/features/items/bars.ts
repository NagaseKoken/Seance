import type { ItemRates } from './sorting';

const EVEN = 50;

export interface RateScale {
  lowestWinRate: number;
  highestWinRate: number;
  highestBuyRate: number;
}

export interface WinRateBar {
  side: 'above' | 'below';
  left: number;
  width: number;
}

export function scaleFor(rates: ItemRates): RateScale {
  const all = Object.values(rates);
  return {
    lowestWinRate: Math.min(EVEN, ...all.map((rate) => rate.winRate)),
    highestWinRate: Math.max(EVEN, ...all.map((rate) => rate.winRate)),
    highestBuyRate: Math.max(0, ...all.map((rate) => rate.buyRate)),
  };
}

export function winRateBar({ winRate, scale }: { winRate: number; scale: RateScale }): WinRateBar {
  const span = scale.highestWinRate - scale.lowestWinRate || 1;
  const position = (value: number) => (100 * (value - scale.lowestWinRate)) / span;
  return {
    side: winRate >= EVEN ? 'above' : 'below',
    left: position(Math.min(EVEN, winRate)),
    width: (100 * Math.abs(winRate - EVEN)) / span,
  };
}

export const buyRateWidth = ({ buyRate, scale }: { buyRate: number; scale: RateScale }): number =>
  scale.highestBuyRate === 0 ? 0 : (100 * buyRate) / scale.highestBuyRate;
