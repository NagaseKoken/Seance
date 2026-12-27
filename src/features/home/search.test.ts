import { expect, test } from 'vitest';
import { findByName } from './search';

const entries = [
  'Bullet Lifesteal',
  'Decay',
  "Hunter's Aura",
  'Life Tap',
  'Lifestrike',
  'Mo & Krill',
  'Spirit Lifesteal',
  'Séance',
].map((name) => ({ name }));

const found = (query: string) => findByName(entries, query).map(({ name }) => name);

test('ignores case, spaces, accents and punctuation', () => {
  expect(found('mo krill')).toEqual(['Mo & Krill']);
  expect(found('mo and krill')).toEqual(['Mo & Krill']);
  expect(found('hunters aura')).toEqual(["Hunter's Aura"]);
  expect(found('HUNTER’S')).toEqual(["Hunter's Aura"]);
  expect(found('seance')).toEqual(['Séance']);
  expect(found('dÉcay')).toEqual(['Decay']);
});

test('puts names that start with the text first, and shows three at most', () => {
  expect(found('life')).toEqual(['Life Tap', 'Lifestrike', 'Bullet Lifesteal']);
});

test('finds nothing for an unknown name or for text without letters', () => {
  expect(found('nobody')).toEqual([]);
  expect(found('')).toEqual([]);
  expect(found(' & ')).toEqual([]);
});
