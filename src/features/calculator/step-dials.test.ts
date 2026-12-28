import { expect, test } from 'vitest';
import { dialsFor } from './step-dials';
import { testRules } from './test-rules';

const [hero] = testRules.heroes;
if (!hero) throw new Error('The test rules have no hero');

test('never has more headshots than bullets', () => {
  const [bullets, headshots] = dialsFor({ step: { kind: 'gun', gun: 0, bullets: 5, headshots: 5 }, hero, tier: 0, longest: null });
  expect(bullets?.less).toMatchObject({ bullets: 4, headshots: 4 });
  expect(headshots?.more).toMatchObject({ headshots: 5 });
});

test('an ability over time can last shorter, and back at full length it follows the upgrades again', () => {
  const step = { kind: 'ability', ability: 2, times: 1, seconds: 4 } as const;
  const [seconds] = dialsFor({ step, hero, tier: 0, longest: 5 });
  expect(seconds).toMatchObject({ value: 4, less: { seconds: 3 }, more: { seconds: null } });
});

test('an ability that only helps other hits has nothing to count', () => {
  const step = { kind: 'ability', ability: 1, times: 1, seconds: null } as const;
  expect(dialsFor({ step, hero, tier: 3, longest: null })).toEqual([]);
});
