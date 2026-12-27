import { z } from 'zod';
import type { Hero } from '@/catalog/schema';
import type { Post } from './api';

const SHOWN = 4;
const VALVE_TIME_ZONE = 'America/Los_Angeles';
const TITLE_DATE = /\b(\d{1,2})-(\d{1,2})-(\d{4})\b/;
const CHANGE_LINE = /^\s*-+\s*([^:]+):/;
const LISTED_LINE = /^\s*-\s*(?=[^\s-])/;
const EVERYDAY_TITLE = /^(?:minor |gameplay )?update$/i;

const calendarDate = z.iso.date();
const valveCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: VALVE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export interface GameUpdate {
  id: string;
  title: string;
  publishedAt: string;
  dateLabel: string;
  url: string;
  heroes: readonly Hero[];
  itemCount: number;
  hasOtherChanges: boolean;
}

const nameKey = (name: string) => name.trim().toLowerCase().replaceAll('’', "'").replace(/^the /, '');

const linesOf = (contents: string): string[] =>
  contents
    .replace(/\[\*\]/g, '\n- ')
    .replace(/\[\/?(?:p|list|olist|h\d)\b[^\]]*\]/g, '\n')
    .replace(/\[\/?[a-z][^\]]*\]/gi, '')
    .split('\n');

function nameIn(line: string): string {
  const name = CHANGE_LINE.exec(line)?.[1];
  return name ? nameKey(name) : '';
}

function publishedOn({ title, postedAt }: Post): string {
  const [, month = '', day = '', year = ''] = TITLE_DATE.exec(title) ?? [];
  const written = calendarDate.safeParse(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
  return written.success ? written.data : valveCalendar.format(postedAt);
}

function labelDate(date: string, now: Date): string {
  const isThisYear = date.slice(0, 4) === valveCalendar.format(now).slice(0, 4);
  return new Date(date).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: isThisYear ? undefined : 'numeric',
  });
}

const cleanTitle = (title: string) =>
  title
    .replace(TITLE_DATE, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s\-–—:.…]+$/, '');

export function selectUpdates({
  posts,
  heroes,
  itemNames,
  now,
}: {
  posts: readonly Post[];
  heroes: readonly Hero[];
  itemNames: readonly string[];
  now: Date;
}): GameUpdate[] {
  const heroByName = new Map(heroes.map((hero) => [nameKey(hero.name), hero]));
  const items = new Set(itemNames.map(nameKey));

  return posts
    .toSorted((a, b) => b.postedAt.getTime() - a.postedAt.getTime())
    .flatMap((post) => {
      const lines = linesOf(post.contents);
      const names = [...new Set(lines.map(nameIn))];
      const changedHeroes = names.flatMap((name) => heroByName.get(name) ?? []);
      const itemCount = names.filter((name) => items.has(name) && !heroByName.has(name)).length;
      const isAnnouncement = post.isPatch && !TITLE_DATE.test(post.title);
      if (changedHeroes.length + itemCount === 0 && !isAnnouncement) return [];

      const publishedAt = publishedOn(post);
      return [
        {
          id: post.id,
          title: cleanTitle(post.title),
          publishedAt,
          dateLabel: labelDate(publishedAt, now),
          url: post.url,
          heroes: changedHeroes,
          itemCount,
          hasOtherChanges: lines.some((line) => {
            const name = nameIn(line);
            return LISTED_LINE.test(line) && !heroByName.has(name) && !items.has(name);
          }),
        },
      ];
    })
    .slice(0, SHOWN);
}

const count = (amount: number, unit: string, units: string) =>
  amount === 0 ? [] : [`${amount} ${amount === 1 ? unit : units}`];

export function describeUpdate({ title, heroes, itemCount, hasOtherChanges }: GameUpdate): string {
  const counts = [...count(itemCount, 'item', 'items'), ...count(heroes.length, 'hero', 'heroes')];
  if (counts.length === 0) return title;
  const changes = `${counts.join(' and ')}${hasOtherChanges ? ', plus other changes' : ''}`;
  return EVERYDAY_TITLE.test(title) ? `Changes to ${changes}` : `${title}: ${changes}`;
}
