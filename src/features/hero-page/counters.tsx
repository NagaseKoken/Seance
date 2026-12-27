import Image from 'next/image';
import Link from 'next/link';
import type { Hero } from '@/catalog/schema';
import type { CounterItem } from '@/counters';
import buildings from '../../../public/art/buildings.webp';
import { CounterPicker } from './counter-picker';
import { CounterPortrait, type PortraitArt } from './counter-portrait';
import { findHeroArt } from './hero-art';

const CARD_SIZE = { width: 280, height: 380 };

function artOf(hero: Hero): PortraitArt {
  const cutOut = findHeroArt(hero.slug);
  return cutOut ? { src: cutOut, width: cutOut.width, height: cutOut.height } : { src: hero.portrait, ...CARD_SIZE };
}

function Heading({ hero, children }: { hero: Hero; children: string }) {
  return (
    <div className="relative z-1 text-shadow-[0_2px_14px_rgb(5_7_12/0.95)]">
      <h2 className="text-[clamp(50px,6vw,84px)] leading-[0.86] font-bold tracking-[-0.025em]">
        Beat {hero.name}
      </h2>
      <p className="mt-4 max-w-[24em] text-pretty">{children}</p>
    </div>
  );
}

export function Counters({ hero, counters, days }: { hero: Hero; counters: readonly CounterItem[]; days: number }) {
  const [best, ...others] = counters;
  const art = artOf(hero);

  return (
    <section
      id="beat"
      aria-label={`Beat ${hero.name}`}
      className="relative isolate scroll-mt-[58px] overflow-hidden px-gutter pt-[clamp(56px,7vw,100px)] pb-[clamp(48px,6vw,84px)]"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 mask-t-from-66% mask-t-to-98% mask-b-from-78% mask-b-to-100%">
        <Image src={buildings} alt="" fill sizes="100vw" className="object-cover object-[60%_50%] brightness-50" />
      </div>
      <div className="relative">
        {best ? (
          <CounterPicker heroName={hero.name} art={art} best={best} others={others}>
            <Heading hero={hero}>
              {others.length > 0
                ? `These items win more often against ${hero.name} than they usually do.`
                : `This item wins more often against ${hero.name} than it usually does.`}
            </Heading>
          </CounterPicker>
        ) : (
          <>
            <div className="sm:w-[46%] lg:w-[44%]">
              <Heading hero={hero}>{`No item stands out against ${hero.name}. Buy what suits your own hero.`}</Heading>
            </div>
            <CounterPortrait art={art} />
            <div className="h-[200px] sm:h-[clamp(380px,34vw,560px)]" />
          </>
        )}
        <div className="relative mt-5 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link
            href="/heroes"
            className="inline-flex h-[58px] items-center rounded-sm bg-amber px-[26px] text-[23px] font-bold text-coal transition-[background-color,scale] duration-250 ease-settle hover:bg-amber-light active:scale-[0.97]"
          >
            All heroes
          </Link>
          <p className="text-[19px] text-muted">
            Last {days} days{best && ', compared with other items at the same price'}.
          </p>
        </div>
      </div>
    </section>
  );
}
