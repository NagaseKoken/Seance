import Image from 'next/image';
import Link from 'next/link';
import haze from '../../../public/art/haze.webp';

export function MatchupInvite() {
  return (
    <section
      aria-labelledby="matchups"
      className="relative mt-[84px] flex min-h-[520px] items-end overflow-hidden md:min-h-[480px] md:items-center"
    >
      <div aria-hidden="true" className="absolute inset-y-0 right-0 w-full overflow-hidden mask-t-from-78% mask-t-to-100% md:w-[74%]">
        <Image src={haze} alt="" fill sizes="(min-width: 768px) 74vw, 100vw" className="animate-drift object-cover object-[50%_14%]" />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_top,var(--color-ink)_12%,rgb(10_13_20/0.55)_60%,transparent)] md:bg-[linear-gradient(to_right,var(--color-ink)_27%,rgb(10_13_20/0.55)_52%,transparent_78%)]"
      />
      <div className="relative max-w-[620px] px-gutter pt-[30px] pb-11">
        <h2 id="matchups" className="mb-3 text-[clamp(46px,5vw,74px)] leading-[0.92] font-bold tracking-[-0.015em]">
          Who are you up against?
        </h2>
        <p className="mb-6 text-[25px] text-balance">Open any hero to see who they do better and worse against.</p>
        <Link
          href="/heroes"
          className="inline-flex h-[58px] items-center rounded-sm bg-amber px-[26px] text-[23px] font-bold text-coal transition-[background-color,scale] duration-250 hover:bg-amber-light active:scale-[0.97]"
        >
          Find a hero
        </Link>
      </div>
    </section>
  );
}
