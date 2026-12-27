import type { Matchup } from '@/stats/summarize';

function outcomeOf(winRate: number) {
  const shown = Number(winRate.toFixed(1));
  if (shown === 50) return 'Wins half';
  return shown > 50 ? 'Wins more than half' : 'Loses more than half';
}

export function describeMatchup({ winRate, edge }: Pick<Matchup, 'winRate' | 'edge'>): string {
  const outcome = outcomeOf(winRate);
  const points = Math.abs(edge).toFixed(1);
  if (Number(points) === 0) return `${outcome}, about as expected`;
  const contrast = winRate >= 50 === edge > 0 ? 'and' : 'but';
  return `${outcome}, ${contrast} does ${points} points ${edge > 0 ? 'better' : 'worse'} than expected`;
}
