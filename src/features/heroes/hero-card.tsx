import Link from 'next/link';
import type { Hero } from '@/catalog/schema';
import { delayBy } from '@/components/css-variables';
import { formatPercent } from '@/components/format';
import { Portrait } from './portrait';

const LOOK = {
  lead: {
    box: 'aspect-[1/1.55] md:aspect-[1/1.62]',
    lean: 'group-hover/hero:scale-[1.12] group-focus-visible/hero:scale-[1.12]',
    plate: 'bg-plate text-[17px] md:text-[20px]',
    name: 'text-[17px] md:text-[clamp(19px,1.9vw,27px)]',
    sizes: '(min-width: 768px) 24vw, 32vw',
  },
  row: {
    box: 'aspect-[1/1.55] md:aspect-[1/1.66]',
    lean: 'group-hover/hero:scale-125 group-focus-visible/hero:scale-125 md:group-hover/hero:scale-[1.42] md:group-focus-visible/hero:scale-[1.42]',
    plate: 'bg-plate text-[17px]',
    name: 'text-[17px] md:text-[18px] md:@max-[70px]:text-[16px]',
    sizes: '(min-width: 1184px) 11vw, (min-width: 768px) 17vw, 32vw',
  },
} as const;

export function HeroCard({
  hero,
  winRate,
  look,
  delay,
  eager = false,
}: {
  hero: Hero;
  winRate: number;
  look: keyof typeof LOOK;
  delay: number;
  eager?: boolean;
}) {
  const { box, lean, plate, name, sizes } = LOOK[look];
  return (
    <Link
      href={`/heroes/${hero.slug}`}
      style={delayBy(delay)}
      prefetch
      className="group/hero relative flex min-w-0 flex-col hover:z-5 focus-visible:z-5 focus-visible:outline-none"
    >
      <span className={`relative block flex-none [clip-path:inset(-80%_-80%_3px)] ${box}`}>
        <span
          className={`absolute bottom-0 -left-[15%] block w-[130%] origin-bottom transition-[scale,filter] duration-500 ease-settle [@media(hover:hover)]:group-has-[a:is(:hover,:focus-visible)]/crowd:group-not-[:is(:hover,:focus-visible)]/hero:brightness-40 ${lean}`}
        >
          <Portrait
            hero={hero}
            sizes={sizes}
            eager={eager}
            className="block w-full animate-stand mask-x-from-83% mask-x-to-100%"
          />
        </span>
      </span>
      <span
        className={`@container relative z-1 -mt-1 block flex-1 px-0.5 pt-2.5 pb-[11px] text-center leading-[1.05] transition-colors duration-300 group-first/hero:md:rounded-l-md group-last/hero:md:rounded-r-md group-hover/hero:bg-amber group-hover/hero:text-coal group-focus-visible/hero:bg-amber group-focus-visible/hero:text-coal ${plate}`}
      >
        <b className={`block font-bold ${name}`}>{hero.name}</b>
        <span className="tracking-[-0.01em] whitespace-nowrap @max-[80px]:text-[16px]">
          {formatPercent(winRate)}
          <span className="@max-[67px]:hidden"> wins</span>
        </span>
      </span>
    </Link>
  );
}
