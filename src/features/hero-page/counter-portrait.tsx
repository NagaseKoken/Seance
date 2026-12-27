import Image, { type StaticImageData } from 'next/image';

export interface PortraitArt {
  src: StaticImageData | string;
  width: number;
  height: number;
}

export interface Tear {
  level: number;
  slope: number;
}

const EDGE = [
  { x: 0, jag: 2 },
  { x: 9, jag: -1.4 },
  { x: 18, jag: 1.2 },
  { x: 27, jag: -2.2 },
  { x: 35, jag: 0.8 },
  { x: 44, jag: -1.6 },
  { x: 53, jag: 2 },
  { x: 62, jag: -0.8 },
  { x: 71, jag: 1.8 },
  { x: 80, jag: -2 },
  { x: 90, jag: 1 },
  { x: 100, jag: -1.8 },
] as const;

const PAPER_WIDTH = 1.1;

const edgeOf = ({ level, slope }: Tear, roughness: number) =>
  EDGE.map(({ x, jag }) => `${x}% ${(level + jag * roughness + slope * (x / 100 - 0.5)).toFixed(2)}%`).join(', ');

const above = (tear: Tear, roughness = 1) => `polygon(${edgeOf(tear, roughness)}, 100% -20%, 0% -20%)`;
const below = (tear: Tear) => `polygon(${edgeOf(tear, 1)}, 100% 100%, 0% 100%)`;

const LAYER = 'absolute inset-0 transition-[clip-path] duration-900 ease-settle';
const UPPER = `${LAYER} -translate-x-[0.6%] -translate-y-[0.8%] -rotate-[0.8deg]`;
const LOWER = `${LAYER} translate-x-[1%] translate-y-[1.8%] rotate-[0.8deg]`;

export function CounterPortrait({ art, tear }: { art: PortraitArt; tear?: Tear }) {
  const picture = (className: string) => (
    <Image {...art} alt="" sizes="(min-width: 1024px) 72vw, (min-width: 640px) 100vw, 150vw" className={`block h-full w-full ${className}`} />
  );

  return (
    <div className="relative h-[200px] sm:static sm:h-0">
      <div
        aria-hidden="true"
        style={{ aspectRatio: `${art.width} / ${art.height}` }}
        className="pointer-events-none absolute -top-5 -right-[34%] h-[440px] mask-t-from-88% mask-t-to-100% mask-b-from-58% mask-b-to-98% mask-l-from-65% mask-l-to-100% sm:-top-[clamp(56px,7vw,100px)] sm:-right-[22%] sm:h-[640px] sm:mask-l-from-45% lg:-right-[4%] lg:h-[clamp(680px,62vw,1000px)] lg:mask-l-from-70%"
      >
        {tear ? (
          <>
            <div className={LOWER} style={{ clipPath: below(tear) }}>
              {picture('brightness-45 grayscale')}
            </div>
            <div className={UPPER} style={{ clipPath: above({ ...tear, level: tear.level + PAPER_WIDTH }, 1.25) }}>
              {picture('brightness-0 invert')}
            </div>
            <div className={UPPER} style={{ clipPath: above(tear) }}>
              {picture('')}
            </div>
          </>
        ) : (
          picture('')
        )}
      </div>
    </div>
  );
}
