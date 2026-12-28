# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js, React, TypeScript and Tailwind. Data comes from the community Deadlock API and Valve's Steam posts. No database or accounts yet. Built so far: Home, Items, Heroes, a full page for each hero, and a damage calculator for any hero against any other. Heroes, abilities, builds, items, game updates and top players are live too; the large hero pictures are files from deadlock.wiki, added by hand for each new hero; nothing is typed in by hand except the plain item descriptions and the calculator's rules for how damage adds up.

## Users

Deadlock players of all levels. Advice is simple by default, with deeper stats available when a player opens them. Working assumption from the voice interview: when the two conflict, newer players who find itemization confusing come first.

## Product Purpose

Séance is a Deadlock tracker site: a full item list that says what each item does, a hero tier list and matchups, builds top players use, a leaderboard, match history and patch notes. Live match is one feature of the site, not its centre: what to buy next, counters for each enemy, all players in the game, and a full build plan.

## Positioning

Everything a tracker needs, easier to read than the others and better looking. Live match help is planned to use a machine learning model.

## Operating Context

- The advisor is used during a live match. The exact device or placement is undecided (the question was skipped), so screens must read quickly on both desktop and phone.
- Match input: automatic, with manual entry as the backup. Working assumption: the player enters a Steam ID and the site looks for their current match.

## Capabilities and Constraints

- Pages: home, items, heroes, hero page, builds, leaderboard, patch notes, my matches, live match.
- English only (working assumption from the voice interview).
- Unverified: whether live data exposes both teams' heroes and items. The community Deadlock API lists active-match endpoints, but live item data is not confirmed.
- Shop tiers are 800, 1600, 3200 and 6400 souls. Items are Weapon, Vitality or Spirit.

## Evidence on Hand

Hero names, item names, categories, costs and healing-reduction values come from deadlock.wiki (read 2026-12-26). Win rates, pick rates, matchups, builds and counter items on the website are real; the mockups still use sample data. There is no licensed game art. The Séance logo is our own; hero and item art belongs to Valve. All player stats, win rates and model confidence figures in mockups are sample data and must be labelled as such.

## Product Principles

1. Each page has one clear job.
2. Live advice always gives its reason and names the enemy that causes it.
3. Simple first, depth on request.
4. Say when the site is unsure or a match was not found, and offer manual entry.

## Accessibility & Inclusion

Motion must respect the reduced-motion setting. Item categories must not be told apart by color alone.
