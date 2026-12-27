import type { Metadata } from 'next';
import cityArt from '../../../public/art/city.webp';
import { Backdrop } from '@/components/backdrop';
import { HeroBrowser } from '@/features/heroes/hero-browser';
import { getHeroStandings } from '@/stats';
import { STATS_DAYS } from '@/stats/window';

export const metadata: Metadata = {
  title: 'Heroes',
  description: 'Every Deadlock hero in a tier list by win rate, with who they do better and worse against.',
};

export default async function HeroesPage() {
  return (
    <>
      <Backdrop image={cityArt} shade="even" className="h-[clamp(560px,62vw,940px)]" />
      <HeroBrowser standings={await getHeroStandings()} days={STATS_DAYS} />
    </>
  );
}
