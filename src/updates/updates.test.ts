import { expect, test } from 'vitest';
import type { Hero } from '@/catalog/schema';
import { parsePosts } from './api';
import { describeUpdate, selectUpdates } from './select';

const NAMES = ['Apollo', 'Bebop', 'Haze', 'Mo & Krill', 'Rat King', 'The Doorman'];
const heroes: Hero[] = NAMES.map((name, id) => ({
  id,
  slug: `hero-${id}`,
  name,
  portrait: 'https://example.com/hero.webp',
  lettering: 'https://example.com/n.svg',
}));
const itemNames = ['Echo Shard', "Hunter's Aura", 'Seraphim Wings'];
const now = new Date('2026-12-27T12:00:00Z');

const post = (changes: Record<string, unknown> = {}) => ({
  gid: '1',
  title: 'Minor Update - 11-29-2026',
  url: 'https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1',
  contents: '[p]- Apollo: Riposte - Reduced knockback[/p]',
  date: Date.UTC(2026, 10, 30, 2) / 1000,
  tags: ['patchnotes'],
  ...changes,
});
const read = (posts: readonly unknown[], at = now) =>
  selectUpdates({ posts: parsePosts({ appnews: { newsitems: posts } }), heroes, itemNames, now: at });
const summaries = (contents: string) => read([post({ contents })]).map(describeUpdate);

test('counts each changed item and hero once, event items included', () => {
  expect(
    summaries(
      '[p][u]Street Brawl Hotfix:[/u][/p][p][/p][p]- Seraphim Wings: No longer grants damage reduction[/p][p]- Echo Shard: Enhanced version[/p][p]- Echo Shard: Cooldown[/p][p]- Bebop: Sticky Bomb - 1% to 1.3%[/p][p]- Bebop: Sticky Bomb - 2.5% to 3.25%[/p][p]- Doorman: Doorway - 45s to 30s[/p][p]- Rat King: Rule, Ratannia! - 9s to 7s[/p]',
    ),
  ).toEqual(['Changes to 2 items and 3 heroes']);
});

test('reads patches written as plain lines and as lists', () => {
  expect(summaries('[b]Items:[/b]\n- Hunter’s Aura: Bullet resist\n\n[b]Heroes:[/b]\n- Mo & Krill: Burrow - Slower')).toEqual([
    'Changes to 1 item and 1 hero',
  ]);
  expect(summaries('[list][*]Haze: Fixation[*][b]Apollo[/b]: Riposte[/list]')).toEqual(['Changes to 2 heroes']);
});

test('does not count map changes, notes, or heroes named in the middle of a line', () => {
  expect(
    summaries('[p]- Mid-Boss: Drop time[/p][p]-- Note: Six tracks[/p][p]- Gun damage up (except for Haze)[/p][p]Haze: a story[/p][p]- Echo Shard: Cost[/p]'),
  ).toEqual(['Changes to 1 item, plus other changes']);
});

test('says when a post changes more than the heroes it names, and which mode it is about', () => {
  const general = '[p]- Base health increased by 25[/p][p]- Haze: Fixation[/p]';
  expect(summaries(general)).toEqual(['Changes to 1 hero, plus other changes']);
  const hotfix = post({ title: 'Street Brawl Hotfix - 12-19-2026' });
  expect(read([hotfix]).map(describeUpdate)).toEqual(['Street Brawl Hotfix: 1 hero']);
});

test('uses the date in the title, or else the day it was posted where Valve is', () => {
  const [hotfix, event] = read([
    post({ title: 'Street Brawl Hotfix - 12-19-2026', date: Date.UTC(2026, 11, 20, 4, 47) / 1000 }),
    post({ title: 'The Broker Arrives...', date: Date.UTC(2026, 11, 19, 3) / 1000 }),
  ]);
  expect(hotfix).toMatchObject({ publishedAt: '2026-12-19', dateLabel: '19 December' });
  expect(event).toMatchObject({ publishedAt: '2026-12-18', dateLabel: '18 December' });
});

test('adds the year once the update is from another year', () => {
  expect(read([post()], new Date('2027-01-02T12:00:00Z'))[0]?.dateLabel).toBe('29 November 2026');
  expect(read([post()], new Date('2027-01-01T03:00:00Z'))[0]?.dateLabel).toBe('29 November');
});

test('shows a patch that changes no hero or item only when its title says what it is', () => {
  const contents = '[p]- Mid-Boss: Drop time reduced[/p]';
  const updates = read([
    post({ title: 'The Broker Arrives for the Holidays...', contents }),
    post({ title: 'Minor Update - 11-30-2026', contents }),
    post({ title: 'Holiday Greetings from NYC', contents, tags: undefined }),
  ]);
  expect(updates.map(describeUpdate)).toEqual(['The Broker Arrives for the Holidays']);
});

test('shows an untagged post when it changes heroes', () => {
  const updates = read([post({ title: 'Halloween 2026 + Gameplay Update', tags: undefined })]);
  expect(updates.map(describeUpdate)).toEqual(['Halloween 2026 + Gameplay Update: 1 hero']);
});

test('shows the newest four, newest first', () => {
  const days = [3, 9, 1, 7, 5];
  const updates = read(days.map((day) => post({ title: 'Update', gid: String(day), date: Date.UTC(2026, 10, day, 20) / 1000 })));
  expect(updates.map(({ id }) => id)).toEqual(['9', '7', '5', '3']);
});

test.each([
  'http://steamcommunity.com/ogg/1',
  'https://steamcommunity.com.example.com/ogg/1',
  'https://steamcommunity.com@example.com/ogg/1',
  'javascript:alert(1)',
])('leaves out a post that links to %s', (url) => {
  expect(read([post({ url })])).toEqual([]);
});

test('rejects an answer that is not the news list', () => {
  expect(() => parsePosts({ appnews: {} })).toThrow();
});
