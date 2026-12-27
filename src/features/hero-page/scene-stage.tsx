'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Ability } from '@/abilities';
import { AbilityDetails } from './ability-details';
import { AbilityIcon } from './ability-icon';
import { AbilityPicker } from './ability-picker';

const LOOK = { x: -26, y: -14 };

const POSES = ['scale-100', 'scale-[1.06] -translate-x-[1.5%]', 'scale-[1.02] translate-x-[1.5%]', 'scale-[1.13] translate-y-[1%]'];

const LIT = [
  { filter: 'brightness(1.75) sepia(0.5) saturate(1.7)' },
  { filter: 'brightness(0.72) saturate(1.2)', offset: 0.28 },
  { filter: 'brightness(1.25) sepia(0.2) saturate(1.3)', offset: 0.42 },
  { filter: 'none' },
];

const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function SceneStage({
  abilities,
  art,
  children,
}: {
  abilities: readonly Ability[];
  art: ReactNode;
  children: ReactNode;
}) {
  const scene = useRef<HTMLElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState(0);
  const [hasChosen, setHasChosen] = useState(false);
  const ability = abilities[chosen];

  useEffect(() => {
    const look = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || prefersStillness()) return;
      const style = scene.current?.style;
      style?.setProperty('--look-x', `${(event.clientX / window.innerWidth - 0.5) * LOOK.x}px`);
      style?.setProperty('--look-y', `${(event.clientY / window.innerHeight - 0.5) * LOOK.y}px`);
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => window.removeEventListener('pointermove', look);
  }, []);

  const choose = (index: number) => {
    if (index === chosen) return;
    setChosen(index);
    setHasChosen(true);
    if (!prefersStillness()) figure.current?.animate(LIT, { duration: 900, easing: 'ease-out' });
  };

  return (
    <section
      ref={scene}
      id="abilities"
      aria-label="Abilities"
      className="relative -mt-24 overflow-clip pt-24 md:min-h-[clamp(780px,100svh-58px,940px)]"
    >
      <div
        aria-hidden="true"
        className="relative h-[112vw] mask-b-from-60% mask-b-to-100% md:absolute md:-top-4 md:-right-4 md:left-[33%] md:h-[clamp(796px,100svh-42px,956px)] md:mask-b-from-72% md:mask-l-from-68% md:mask-l-to-100%"
      >
        <div className="h-full translate-x-(--look-x,0px) translate-y-(--look-y,0px) transition-transform duration-400 ease-out">
          <div className="h-full animate-settle">
            <div
              ref={figure}
              data-pose={chosen}
              className={`h-full origin-[50%_24%] transition-[scale,translate] duration-1000 ease-settle ${POSES[chosen % POSES.length]}`}
            >
              {art}
            </div>
          </div>
        </div>
        {hasChosen && ability && (
          <AbilityIcon
            key={ability.id}
            icon={ability.icon}
            isLit
            sizes="260px"
            className="absolute top-[24%] left-1/2 -ml-[13%] w-[26%] animate-burst opacity-0"
          />
        )}
      </div>
      <div
        aria-hidden="true"
        className="absolute top-0 right-0 h-[190px] w-[560px] bg-[radial-gradient(farthest-side_at_100%_0,var(--color-ink)_16%,transparent)] opacity-95 max-md:hidden"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-[62%] w-[66vw] bg-linear-to-r from-ink/78 from-72% to-transparent mask-t-from-70% mask-t-to-100% max-md:hidden xl:w-[60vw]"
      />
      <div className="relative -mt-[34vw] px-gutter pb-8 text-shadow-[0_2px_14px_rgb(5_7_12/0.85)] md:mt-0">
        {children}
        <h2 className="sr-only">Abilities</h2>
        <AbilityPicker abilities={abilities} chosen={chosen} hasChosen={hasChosen} onChoose={choose} />
        {ability ? (
          <AbilityDetails ability={ability} />
        ) : (
          <p className="mt-4 text-[21px]">The abilities are not known yet.</p>
        )}
      </div>
    </section>
  );
}
