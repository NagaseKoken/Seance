import Image, { getImageProps } from 'next/image';
import type { Ability } from '@/abilities';
import { cssVariables } from '@/components/css-variables';

const PLACES = [
  { word: 'First', size: 84 },
  { word: 'Second', size: 68 },
  { word: 'Third', size: 54 },
] as const;

function AmberIcon({ icon, size }: { icon: string; size: number }) {
  const { props } = getImageProps({ src: icon, alt: '', width: size, height: size });
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, ...cssVariables({ '--icon': `url("${props.src}")` }) }}
      className="block bg-amber mask-(image:--icon) mask-contain mask-center mask-no-repeat"
    />
  );
}

export function BuildAbilities({ maxOrder }: { maxOrder: readonly Ability[] }) {
  return (
    <div>
      <h3 className="mb-3 text-[27px] leading-none font-bold">Max abilities in this order</h3>
      <ol className="flex gap-[clamp(14px,2vw,30px)]">
        {maxOrder.slice(0, PLACES.length).map(({ id, name, icon }, index) => {
          const { word, size } = PLACES[index] ?? PLACES[2];
          const isFirst = index === 0;
          return (
            <li key={id} className="min-w-0">
              <span className="flex h-[84px] items-end">
                {isFirst ? <AmberIcon icon={icon} size={size} /> : <Image src={icon} alt="" width={size} height={size} />}
              </span>
              <span className="mt-2 block text-[18px] leading-tight text-muted">{word}</span>
              <strong className={`block max-w-[8em] text-[19px] leading-[1.05] ${isFirst ? 'text-amber' : ''}`}>{name}</strong>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
