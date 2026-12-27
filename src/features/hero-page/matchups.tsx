import Image from 'next/image';
import uptown from '../../../public/art/uptown.webp';
import type { Hero } from '@/catalog/schema';
import type { HeroStanding } from '@/stats/summarize';
import { MatchupDuel } from './matchup-duel';

export function Matchups({
  hero,
  standing: { betterAgainst, worseAgainst },
}: {
  hero: Hero;
  standing: HeroStanding;
}) {
  const first = betterAgainst[0] ?? worseAgainst[0];
  return (
    <section
      id="matchups"
      aria-label="Matchups"
      className="relative scroll-mt-[58px] overflow-hidden px-gutter py-[clamp(48px,6vw,84px)]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 bottom-[18%] mask-t-from-86% mask-t-to-100% mask-b-from-50% mask-b-to-96%"
      >
        <Image src={uptown} alt="" fill sizes="100vw" className="object-cover object-[50%_40%] brightness-40" />
      </div>
      <div className="relative">
        <h2 className="text-[clamp(50px,6vw,84px)] leading-[0.86] font-bold tracking-[-0.025em]">Matchups</h2>
        <p className="mt-3.5 max-w-[34em] text-balance">
          {first
            ? `Pick a hero to see how often ${hero.name} wins against them. “Expected” comes from how often both heroes usually win.`
            : `There are not enough games yet to compare ${hero.name} with other heroes.`}
        </p>
        {first && <MatchupDuel hero={hero} first={first} betterAgainst={betterAgainst} worseAgainst={worseAgainst} />}
      </div>
    </section>
  );
}
