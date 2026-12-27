import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAbilities } from '@/abilities';
import { getBuild } from '@/builds';
import { findHero, getHeroes } from '@/catalog';
import { getCounters } from '@/counters';
import { Build } from '@/features/hero-page/build';
import { Counters } from '@/features/hero-page/counters';
import { Matchups } from '@/features/hero-page/matchups';
import { Scene } from '@/features/hero-page/scene';
import { SectionNav } from '@/features/hero-page/section-nav';
import { getHeroStandings } from '@/stats';
import { STATS_DAYS } from '@/stats/window';

export const instant = false;
export const ensureStatic = 'navigation';

export const generateStaticParams = async () => (await getHeroes()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<'/heroes/[slug]'>): Promise<Metadata> {
  const hero = await findHero((await params).slug);
  if (!hero) return { title: 'Hero not found' };
  return {
    title: hero.name,
    description: `${hero.name} in Deadlock: the build high-rank players buy, win rate, abilities, matchups and the items that beat ${hero.name}.`,
  };
}

export default async function HeroPage({ params }: PageProps<'/heroes/[slug]'>) {
  const hero = await findHero((await params).slug);
  if (!hero) notFound();
  const [standings, abilities, build, counters] = await Promise.all([
    getHeroStandings(),
    getAbilities(hero),
    getBuild(hero),
    getCounters(hero),
  ]);
  const standing = standings.find((candidate) => candidate.hero.slug === hero.slug);
  const sections = [
    ...(abilities.length > 0 ? [{ id: 'abilities', label: 'Abilities' }] : []),
    { id: 'build', label: 'Build' },
    ...(standing ? [{ id: 'matchups', label: 'Matchups' }] : []),
    { id: 'beat', label: `Beat ${hero.name}` },
  ];

  return (
    <main>
      <Scene hero={hero} standing={standing} abilities={abilities} days={STATS_DAYS} />
      <SectionNav sections={sections} />
      <Build hero={hero} build={build} abilities={abilities} days={STATS_DAYS} />
      {standing && <Matchups hero={hero} standing={standing} />}
      <Counters hero={hero} counters={counters} days={STATS_DAYS} />
    </main>
  );
}
