import Image from 'next/image';
import type { Ability } from '@/abilities';
import type { Hero } from '@/catalog/schema';
import type { HeroStanding } from '@/stats/summarize';
import { SceneArt } from './scene-art';
import { SceneFacts } from './scene-facts';
import { SceneStage } from './scene-stage';

export function Scene({
  hero,
  standing,
  abilities,
  days,
}: {
  hero: Hero;
  standing: HeroStanding | undefined;
  abilities: readonly Ability[];
  days: number;
}) {
  return (
    <SceneStage abilities={abilities} art={<SceneArt hero={hero} />}>
      <h1 className="relative h-[27vw] max-h-[190px] w-full max-w-[400px] translate-x-[calc(var(--look-x,0px)*-0.6)] transition-transform duration-500 ease-out md:h-[150px] lg:h-[clamp(150px,23svh,230px)] md:max-h-none md:w-[calc(49vw-var(--spacing-gutter))] md:max-w-[780px]">
        <Image
          src={hero.lettering}
          alt={hero.name}
          fill
          unoptimized
          loading="eager"
          className="animate-stamp object-contain object-left-bottom text-[56px] leading-none font-bold brightness-[0.877] drop-shadow-[0_6px_18px_rgb(5_7_12/0.6)] sepia-[0.4] md:object-left"
        />
      </h1>
      <SceneFacts hero={hero} standing={standing} days={days} />
    </SceneStage>
  );
}
