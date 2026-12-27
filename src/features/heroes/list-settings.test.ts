import { expect, test } from 'vitest';
import { readSettings, writeSettings, type ListSettings } from './list-settings';

const untouched: ListSettings = { query: '', view: 'tiers', sort: { column: 'winRate', direction: 'descending' } };

test('keeps the address clean until something is chosen', () => {
  expect(writeSettings(untouched)).toBe('');
  expect(readSettings('')).toEqual(untouched);
});

test('brings back the search, the view and the sorting from the address', () => {
  const chosen: ListSettings = { query: 'mo & k', view: 'table', sort: { column: 'name', direction: 'ascending' } };
  expect(readSettings(writeSettings(chosen))).toEqual(chosen);
  const lowestFirst: ListSettings = { ...untouched, sort: { column: 'winRate', direction: 'ascending' } };
  expect(readSettings(writeSettings(lowestFirst))).toEqual(lowestFirst);
});

test('ignores words it does not know', () => {
  expect(readSettings('?view=cards&sort=luck&order=up')).toEqual(untouched);
});
