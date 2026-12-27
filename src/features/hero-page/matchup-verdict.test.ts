import { expect, test } from 'vitest';
import { describeMatchup } from './matchup-verdict';

test('says both how often a hero wins and how that compares with what was expected', () => {
  expect(describeMatchup({ winRate: 59, edge: 1.6 })).toBe('Wins more than half, and does 1.6 points better than expected');
  expect(describeMatchup({ winRate: 43.8, edge: -1.4 })).toBe('Loses more than half, and does 1.4 points worse than expected');
});

test('does not call a won matchup lost, or a lost one won', () => {
  expect(describeMatchup({ winRate: 55, edge: -1.3 })).toBe('Wins more than half, but does 1.3 points worse than expected');
  expect(describeMatchup({ winRate: 47.6, edge: 1.3 })).toBe('Loses more than half, but does 1.3 points better than expected');
});

test('agrees with the rounded number on the page', () => {
  expect(describeMatchup({ winRate: 50.04, edge: 0.9 })).toBe('Wins half, and does 0.9 points better than expected');
  expect(describeMatchup({ winRate: 51, edge: -0.04 })).toBe('Wins more than half, about as expected');
});
