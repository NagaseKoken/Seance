import type { Matchup } from '@/stats/summarize';
import { formatPercent } from '@/components/format';
import { Portrait } from '@/features/heroes/portrait';

export const MATCHUP_PORTRAIT_SIZES = '280px';

export function MatchupCard({
  matchup: { hero, winRate },
  chosen,
  onChoose,
}: {
  matchup: Matchup;
  chosen: boolean;
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onChoose}
      className="group/rival relative flex min-w-0 flex-col text-center hover:z-2 focus-visible:z-3 focus-visible:outline-none aria-pressed:z-2"
    >
      <span className="relative block aspect-[1/1.46] w-full flex-none [clip-path:inset(-60%_-60%_0)]">
        <span className="absolute bottom-0 -left-[5%] block w-[110%] origin-bottom brightness-60 transition-[scale,filter] duration-600 ease-settle group-hover/rival:scale-108 group-hover/rival:brightness-100 group-focus-visible/rival:scale-108 group-focus-visible/rival:brightness-100 group-aria-pressed/rival:scale-112 group-aria-pressed/rival:brightness-100">
          <Portrait hero={hero} sizes={MATCHUP_PORTRAIT_SIZES} className="block w-full [clip-path:inset(1px)] mask-x-from-83% mask-x-to-98%" />
        </span>
      </span>
      <span className="@container relative -mt-1 block w-full flex-1 bg-plate px-0.5 pt-2.5 pb-3 text-[17px] leading-[1.08] outline-offset-3 outline-amber transition-colors duration-300 group-first/rival:rounded-l-md group-last/rival:rounded-r-md group-hover/rival:bg-cream/20 group-focus-visible/rival:outline-3 group-aria-pressed/rival:bg-amber group-aria-pressed/rival:text-coal sm:text-[19px]">
        <b className="block text-[17px] font-bold sm:text-[clamp(19px,1.6vw,23px)]">{hero.name}</b>
        <span className="tracking-[-0.01em] whitespace-nowrap">
          {formatPercent(winRate)}
          <span className="@max-[76px]:sr-only"> wins</span>
        </span>
      </span>
    </button>
  );
}
