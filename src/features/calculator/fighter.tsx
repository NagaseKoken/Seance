import Image from 'next/image';
import { cssVariables } from '@/components/css-variables';
import type { HeroRules } from '@/damage/model';
import { Portrait } from '@/features/heroes/portrait';
import { findHeroArt } from '@/features/hero-page/hero-art';
import { looksAway } from './art-facing';
import type { Side } from './fight-state';

const PLACE = {
  me: { art: 'left-0', look: 'translate-x-(--my-look-x,0px)', from: '-14%', name: 'left-gutter text-left', word: 'object-left-bottom' },
  enemy: { art: 'right-0', look: 'translate-x-(--enemy-look-x,0px)', from: '14%', name: 'right-gutter text-right', word: 'ml-auto object-right-bottom' },
} as const satisfies Record<Side, Record<string, string>>;

const ART_WIDTH = '(min-width: 700px) 46vw, 60vw';

export function FighterArt({ side, hero, isDead }: { side: Side; hero: HeroRules; isDead: boolean }) {
  const art = findHeroArt(hero.slug);
  const isFlipped = looksAway({ slug: hero.slug, side });
  const cutEdgeFacesCentre = (side === 'enemy') === isFlipped;
  const look = `absolute inset-x-0 bottom-0 mx-auto w-auto max-w-full mask-t-from-80% mask-t-to-100% mask-b-from-72% mask-b-to-100% transition-[filter] duration-600 ${isDead ? 'brightness-55 grayscale-85' : ''}`;
  return (
    <div
      aria-hidden="true"
      style={cssVariables({ '--from': PLACE[side].from })}
      className={`absolute bottom-0 h-[640px] w-[46%] animate-enter mx-[-3.5%] max-[700px]:-top-3.5 max-[700px]:bottom-auto max-[700px]:h-[290px] max-[700px]:w-[60%] ${PLACE[side].art}`}
    >
      <div className={`relative size-full translate-y-(--look-y,0px) transition-transform duration-400 ease-out ${PLACE[side].look}`}>
        {art ? (
          <Image
            src={art}
            alt=""
            loading="eager"
            fetchPriority="high"
            sizes={ART_WIDTH}
            className={`h-auto max-h-full ${look} ${isFlipped ? '-scale-x-100' : ''} ${cutEdgeFacesCentre ? 'mask-r-from-80% mask-r-to-100%' : ''}`}
          />
        ) : (
          <Portrait hero={hero} sizes="420px" eager className={`h-[85%] mask-x-from-80% mask-x-to-100% ${look}`} />
        )}
      </div>
    </div>
  );
}

export function FighterName({
  side,
  hero,
  level,
  onChange,
}: {
  side: Side;
  hero: HeroRules;
  level: number;
  onChange: (button: HTMLElement) => void;
}) {
  return (
    <button
      type="button"
      onClick={(event) => onChange(event.currentTarget)}
      aria-label={`Change ${side === 'me' ? 'your hero' : 'the enemy'}, now ${hero.name}`}
      className={`absolute bottom-3.5 z-3 transition-transform duration-500 ease-settle hover:-translate-y-1 max-[700px]:top-[196px] max-[700px]:bottom-auto ${PLACE[side].name}`}
    >
      <Image
        key={hero.slug}
        src={hero.lettering}
        alt={hero.name}
        width={300}
        height={70}
        unoptimized
        loading="eager"
        className={`block h-[70px] w-auto max-w-[30vw] object-contain text-[44px] leading-none font-bold brightness-[0.871] drop-shadow-[0_4px_14px_rgb(5_7_12/0.8)] sepia-[0.371] max-[700px]:h-11 max-[700px]:max-w-[40vw] ${PLACE[side].word}`}
      />
      <span className="mt-2 inline-block text-[19px] font-semibold text-shadow-[0_1px_8px_rgb(5_7_12/0.9)]">
        {side === 'me' ? 'You' : 'Enemy'}, level {level}.{' '}
        <span className="text-amber underline underline-offset-4 max-[700px]:block">Change hero</span>
      </span>
    </button>
  );
}
