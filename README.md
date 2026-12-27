# Séance

Deadlock stats, builds and matchups, easy to read and live from the game's data.

Built with Next.js, React, TypeScript and Tailwind.

## Pages

Working, all with live data:

- **Home**: search, best heroes, game updates, top players
- **Items**: what every item does
- **Heroes**: a tier list, plus a page for each hero with abilities, build, matchups and items that work against them

Planned: builds, leaderboard, patch notes, my matches and live match help. `PRODUCT.md` says what the site is for and how it should work.

## Run it

You need Node.js. From this folder:

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:3000.

## Check it

| Command | What it checks |
|---|---|
| `npm run typecheck` | Types |
| `npm run lint` | Code rules |
| `npm test` | Reading the live data, tiers, search and sorting |
| `npm run build`, then `npm run test:browser` | Every page in Chrome, at computer and phone size |

## Where things are

- `src/app`: one folder per page. Each item and hero has its own link, such as `/items/healing-rite`.
- `src/features`: the parts that belong to one page
- `src/components`: parts shared by every page
- `src/catalog`: items and heroes from the Deadlock API
- `src/abilities`: each hero's four abilities, from the Deadlock API
- `src/builds`: what high-rank players buy with each hero, and which ability they max first
- `src/counters`: items that win more often against a hero than they usually do
- `src/updates`: Valve's Steam posts, and which heroes and items each one changed
- `src/leaderboard`: the top players of each region, from the Deadlock API
- `src/refresh.ts`: how often live data is fetched again
- `src/stats`: win rates from the Deadlock API, and the tier rules in `tiers.ts`

## Data

The hero pages need about 70 requests when nothing is saved yet, so a first build of the day takes about a minute. `src/stats/api.ts` sends at most 6 at once and tries again when one fails, and `next.config.ts` builds all pages in one worker so that no request is sent twice. Heavy requests are split by day or week, because the service gives up after about 20 seconds.

- Builds count games whose average rank is Ascendant or higher.
- A counter item is listed only when the difference is clearly more than chance, compared with other items at the same price. Some heroes have none.
- `public/art/heroes` holds one large picture per hero, from deadlock.wiki. For a new hero, add `slug.webp` there and list it in `src/features/hero-page/hero-art.ts`. Until then the page uses the small card from the service. `matchup-facing.ts` says which way each portrait looks.

Win rates cover the last 14 full days in UTC and are refreshed about every hour. They come from [deadlock-api.com](https://deadlock-api.com), a community service. If it is down, a new build fails and the pages already online keep their last numbers.

Items and heroes (names, prices, stats, cooldowns, pictures) come from the same service, also about every hour. After a game update there is nothing to edit.

- An item is shown when the shop sells it and its picture is in the folder of a normal shop type (weapon, vitality or spirit). Street Brawl and holiday items have their own picture folders, so they stay out.
- If the service sends far too few items or heroes, the answer is refused and the pages keep their last good version.
- `src/catalog/plain-descriptions.json` holds our plain sentence for each item, next to the official text and stat names it was written for. When the game changes either of those, the page shows the official text until someone writes a new sentence. Do not put numbers in these sentences.
- `src/catalog/wording.ts` swaps a few game terms for plainer words, such as "Barrier" for "Shield". Other names are shown as the game gives them.

Home also shows Valve's own Steam posts and the leaderboard. The newest four posts that change a hero or an item are listed, plus patch posts with a real title.

The pictures are Valve's artwork. Check Valve's rules before the site goes public.

Séance is a fan project. It is not made by or connected to Valve. Deadlock and its art belong to Valve.
