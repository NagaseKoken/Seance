import Link from 'next/link';
import { delayBy } from '@/components/css-variables';
import { formatPercent } from '@/components/format';
import { Portrait } from '@/features/heroes/portrait';
import type { HeroStanding } from '@/stats/summarize';

const SHOWN_ON_PHONES = 4;

function BestHero({ hero, winRate, order }: Pick<HeroStanding, 'hero' | 'winRate'> & { order: number }) {
  const onPhones = order < SHOWN_ON_PHONES;
  return (
    <li className={onPhones ? 'min-w-0 flex-1' : 'hidden min-w-0 flex-1 min-[860px]:block'}>
      <Link
        href={`/heroes/${hero.slug}`}
        style={delayBy(0.15 + order * 0.07)}
        className="group block rounded-sm text-center transition-colors duration-300 hover:text-amber"
      >
        <span className="block [clip-path:inset(-20%_0_0)]">
          <span className="block transition-transform duration-600 ease-settle group-hover:-translate-y-[4%] group-focus-visible:-translate-y-[4%]">
            <Portrait
              hero={hero}
              sizes="(min-width: 860px) 12vw, 24vw"
              eager={onPhones}
              className="block aspect-[280/380] w-full animate-stand object-cover object-bottom mask-x-from-82% mask-x-to-100%"
            />
          </span>
        </span>
        <strong className="mt-2 block text-[clamp(18px,1.7vw,24px)] leading-[1.05]">{hero.name}</strong>
        <span className="block text-[clamp(15px,4.5vw,19px)] font-semibold whitespace-nowrap text-amber">{formatPercent(winRate)} wins</span>
      </Link>
    </li>
  );
}

export function BestHeroes({ best, total }: { best: readonly HeroStanding[]; total: number }) {
  return (
    <section aria-labelledby="best-heroes" className="relative z-10 px-gutter pb-5">
      <div
        aria-hidden="true"
        className="absolute inset-[24%_0_0] bg-[linear-gradient(to_top,var(--color-ink)_22%,rgb(10_13_20/0.72)_52%,transparent)]"
      />
      <div className="relative mb-1.5 flex flex-wrap items-baseline justify-between gap-x-6 text-shadow-[0_2px_14px_rgb(5_7_12/0.95)]">
        <h2 id="best-heroes" className="text-[clamp(30px,3vw,42px)] leading-[1.1] font-bold">
          Best heroes right now
        </h2>
        <Link
          href="/heroes"
          className="py-[9px] font-semibold underline underline-offset-[5px] transition-colors hover:text-amber"
        >
          All {total} heroes
        </Link>
      </div>
      <ul className="relative flex gap-1">
        {best.map(({ hero, winRate }, order) => (
          <BestHero key={hero.slug} hero={hero} winRate={winRate} order={order} />
        ))}
      </ul>
    </section>
  );
}
