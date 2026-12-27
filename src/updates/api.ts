import { z } from 'zod';

const NEWS_URL =
  'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1422450&count=30&maxlength=0&feeds=steam_community_announcements';
const ITEMS_URL = 'https://api.deadlock-api.com/v1/assets/items/by-type/upgrade';

const steamAddress = z.url({
  protocol: /^https$/,
  hostname: /^(?:store\.steampowered\.com|steamcommunity\.com|steamstore-a\.akamaihd\.net)$/,
});

const news = z.object({
  appnews: z.object({
    newsitems: z.array(
      z.object({
        gid: z.string(),
        title: z.string(),
        url: z.string(),
        contents: z.string(),
        date: z.number(),
        tags: z.array(z.string()).default([]),
      }),
    ),
  }),
});

const namedItems = z.array(z.object({ name: z.string() }));

export interface Post {
  id: string;
  title: string;
  url: string;
  contents: string;
  postedAt: Date;
  isPatch: boolean;
}

export const parsePosts = (response: unknown): Post[] =>
  news
    .parse(response)
    .appnews.newsitems.filter(({ url }) => steamAddress.safeParse(url).success)
    .map(({ gid, title, url, contents, date, tags }) => ({
      id: gid,
      title,
      url,
      contents,
      postedAt: new Date(date * 1000),
      isPatch: tags.includes('patchnotes'),
    }));

async function request(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${new URL(url).hostname} answered ${response.status}`);
  return response.json();
}

export const fetchPosts = async () => parsePosts(await request(NEWS_URL));
export const fetchItemNames = async () => namedItems.parse(await request(ITEMS_URL)).map(({ name }) => name);
