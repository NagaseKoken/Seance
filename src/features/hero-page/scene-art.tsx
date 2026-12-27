import Image from 'next/image';
import type { Hero } from '@/catalog/schema';
import { Portrait } from '@/features/heroes/portrait';
import { findHeroArt } from './hero-art';

export function SceneArt({ hero }: { hero: Hero }) {
  const art = findHeroArt(hero.slug);
  if (!art) {
    return (
      <Portrait
        hero={hero}
        sizes="420px"
        eager
        className="absolute bottom-0 left-1/2 h-[92%] w-auto max-w-none -translate-x-1/2 mask-x-from-80% mask-x-to-100% md:h-[62%]"
      />
    );
  }
  return (
    <Image
      src={art}
      alt=""
      preload
      fetchPriority="high"
      sizes="(min-width: 768px) 1100px, 150vw"
      className="relative left-1/2 block h-full w-auto max-w-none -translate-x-1/2 xl:left-0 xl:ml-auto xl:translate-x-0"
    />
  );
}
