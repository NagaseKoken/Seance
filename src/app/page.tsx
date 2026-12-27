import { getHeroes, getItems } from '@/catalog';
import { MatchupInvite } from '@/features/home/matchup-invite';
import { Opening } from '@/features/home/opening';
import { PopularItems } from '@/features/home/popular-items';
import { TopPlayers } from '@/features/home/top-players';
import { UpdatesList } from '@/features/home/updates-list';
import { getTopPlayers } from '@/leaderboard';
import { getHeroStandings, getItemRates } from '@/stats';
import { getUpdates } from '@/updates';

export default async function HomePage() {
  const [heroes, items, standings, rates, updates, players] = await Promise.all([
    getHeroes(),
    getItems(),
    getHeroStandings(),
    getItemRates(),
    getUpdates(),
    getTopPlayers(),
  ]);

  return (
    <main>
      <Opening standings={standings} heroes={heroes} items={items} />
      <div className="flex flex-col gap-[72px] px-gutter pt-[54px]">
        <div className="grid gap-x-[clamp(30px,5vw,84px)] gap-y-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <UpdatesList updates={updates} />
          <TopPlayers players={players} />
        </div>
        <PopularItems items={items} rates={rates} />
      </div>
      <MatchupInvite />
    </main>
  );
}
