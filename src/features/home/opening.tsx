import type { Hero, Item } from '@/catalog/schema';
import { Brand } from '@/components/brand';
import type { HeroStanding } from '@/stats/summarize';
import { BestHeroes } from './best-heroes';
import { OpeningScene } from './opening-scene';
import { SearchBox } from './search-box';

const BEST_HEROES = 8;

export function Opening({
  standings,
  heroes,
  items,
}: {
  standings: readonly HeroStanding[];
  heroes: readonly Hero[];
  items: readonly Item[];
}) {
  const best = standings.toSorted((a, b) => b.winRate - a.winRate).slice(0, BEST_HEROES);
  const winRates = new Map(standings.map(({ hero, winRate }) => [hero.slug, winRate]));

  return (
    <div className="relative -mt-22 flex min-h-[760px] flex-col justify-between gap-10 pt-22 sm:min-h-[880px]">
      <OpeningScene />
      <div className="relative z-20 flex flex-col items-center px-[18px] pt-[clamp(8px,2vw,26px)]">
        <h1 aria-label="Séance" className="drop-shadow-[0_6px_18px_rgb(5_7_12/0.6)]">
          <span className="block animate-settle">
            <Brand size="opening" />
          </span>
        </h1>
        <p className="mb-[clamp(14px,1.6vw,22px)] text-center text-balance text-[clamp(21px,1.9vw,26px)] font-semibold text-shadow-[0_2px_14px_rgb(5_7_12/0.9)]">
          Deadlock stats for every hero and item
        </p>
        <SearchBox
          heroes={heroes.map(({ slug, name, portrait }) => ({
            slug,
            name,
            portrait,
            winRate: winRates.get(slug) ?? null,
          }))}
          items={items.map(({ slug, name, icon, price }) => ({ slug, name, icon, price }))}
        />
      </div>
      <BestHeroes best={best} total={heroes.length} />
    </div>
  );
}
